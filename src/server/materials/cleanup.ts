import { prisma } from "@/lib/db";
import { MATERIALS_POLICY } from "@/server/materials/policy";
import type { MaterialStorageAdapter } from "@/server/materials/storage/types";

export interface CleanupBatchSummary {
  dryRun: boolean;
  expiredReservations: number;
  expiredMaterialsQueued: number;
  jobsClaimed: number;
  jobsPurged: number;
  jobsRetried: number;
  elapsedMs: number;
}

function backoffDelayMs(attempts: number): number {
  const exp = Math.min(8, Math.max(0, attempts - 1));
  return Math.min(24 * 60 * 60 * 1000, 60_000 * Math.pow(2, exp));
}

export async function runMaterialsCleanupBatch(params: {
  storage: MaterialStorageAdapter | null;
  workerId: string;
  batchSize?: number;
  runtimeBudgetMs?: number;
  dryRun?: boolean;
  now?: Date;
}): Promise<CleanupBatchSummary> {
  const startedAt = Date.now();
  const now = params.now ?? new Date();
  const batchSize = Math.min(
    50,
    Math.max(1, params.batchSize ?? MATERIALS_POLICY.cleanupBatchSize)
  );
  const budgetMs =
    params.runtimeBudgetMs ?? MATERIALS_POLICY.cleanupRuntimeBudgetMs;
  const dryRun = params.dryRun ?? false;

  let expiredReservations = 0;
  let expiredMaterialsQueued = 0;
  let jobsClaimed = 0;
  let jobsPurged = 0;
  let jobsRetried = 0;

  // 1. Reclaim expired PENDING upload reservations (wait until both expiresAt and signedPutExpiresAt passed)
  const staleReservations = await prisma.materialUploadReservation.findMany({
    where: {
      state: "PENDING",
      expiresAt: { lte: now },
      signedPutExpiresAt: { lte: now },
    },
    include: { material: { select: { id: true, version: true, status: true } } },
    take: batchSize,
  });

  if (!dryRun) {
    for (const res of staleReservations) {
      const cleanupAt =
        res.stagingCleanupAfterAt && res.stagingCleanupAfterAt > now
          ? res.stagingCleanupAfterAt
          : now;
      await prisma.$transaction(async (tx) => {
        const claimedRes = await tx.materialUploadReservation.updateMany({
          where: { id: res.id, state: "PENDING" },
          data: { state: "EXPIRED" },
        });
        if (claimedRes.count !== 1) return;

        expiredReservations++;
        await tx.communityMaterial.updateMany({
          where: {
            id: res.materialId,
            status: "RESERVED",
            version: res.material.version,
          },
          data: {
            status: "EXPIRED",
            retentionState: "EXPIRED",
            cleanupStatus: "queued_expired_reservation",
            cleanupNextRetryAt: cleanupAt,
            version: { increment: 1 },
          },
        });

        await tx.materialCleanupJob.create({
          data: {
            materialId: res.materialId,
            reservationId: res.id,
            storageKey: res.stagingKey,
            versionId: res.stagingVersionId,
            purpose: "STAGING",
            bytes: BigInt(res.declaredBytes),
            ownerLedgerId: `user:${res.ownerId}`,
            status: "PENDING",
            nextRetryAt: cleanupAt,
          },
        });
      });
    }
  } else {
    expiredReservations = staleReservations.length;
  }

  // 2. Hide & queue materials past accessExpiresAt or retentionDeadlineAt
  const dueMaterials = await prisma.communityMaterial.findMany({
    where: {
      status: { in: ["APPROVED", "PENDING_REVIEW", "QUARANTINED", "HIDDEN", "REJECTED"] },
      OR: [
        { retentionDeadlineAt: { lte: now } },
        { accessExpiresAt: { lte: now } },
      ],
    },
    select: {
      id: true,
      uploaderId: true,
      storageKey: true,
      sealedVersionId: true,
      actualBytes: true,
      declaredBytes: true,
      version: true,
    },
    take: batchSize,
  });

  if (!dryRun) {
    for (const mat of dueMaterials) {
      await prisma.$transaction(async (tx) => {
        const updated = await tx.communityMaterial.updateMany({
          where: {
            id: mat.id,
            version: mat.version,
            status: { notIn: ["EXPIRED", "DELETE_PENDING", "PURGED"] },
          },
          data: {
            status: "EXPIRED",
            retentionState: "EXPIRED",
            cleanupStatus: "queued_expired",
            cleanupNextRetryAt: now,
            version: { increment: 1 },
          },
        });
        if (updated.count !== 1) return;
        expiredMaterialsQueued++;
        await tx.materialCleanupJob.create({
          data: {
            materialId: mat.id,
            storageKey: mat.storageKey,
            versionId: mat.sealedVersionId,
            purpose: "EXPIRED",
            bytes: BigInt(mat.actualBytes ?? mat.declaredBytes),
            ownerLedgerId: mat.uploaderId ? `user:${mat.uploaderId}` : null,
            status: "PENDING",
            nextRetryAt: now,
          },
        });
      });
    }
  } else {
    expiredMaterialsQueued = dueMaterials.length;
  }

  // 3. Process due MaterialCleanupJobs within runtime budget
  if (!params.storage || dryRun) {
    return {
      dryRun,
      expiredReservations,
      expiredMaterialsQueued,
      jobsClaimed: 0,
      jobsPurged: 0,
      jobsRetried: 0,
      elapsedMs: Date.now() - startedAt,
    };
  }

  const leaseUntil = new Date(
    now.getTime() + MATERIALS_POLICY.cleanupLeaseTtlMs
  );
  const dueJobs = await prisma.materialCleanupJob.findMany({
    where: {
      OR: [
        { status: "PENDING", nextRetryAt: { lte: now } },
        { status: "CLAIMED", leaseExpiresAt: { lt: now } },
      ],
    },
    orderBy: [{ nextRetryAt: "asc" }, { createdAt: "asc" }],
    take: batchSize,
  });

  for (const job of dueJobs) {
    if (Date.now() - startedAt >= budgetMs) break;

    const claimed = await prisma.materialCleanupJob.updateMany({
      where: {
        id: job.id,
        OR: [
          { status: "PENDING" },
          { status: "CLAIMED", leaseExpiresAt: { lt: now } },
        ],
      },
      data: {
        status: "CLAIMED",
        leaseOwner: params.workerId,
        leaseExpiresAt: leaseUntil,
        attempts: { increment: 1 },
      },
    });
    if (claimed.count !== 1) continue;
    jobsClaimed++;

    try {
      // ORPHAN jobs must re-check live material & reservation references before deleting
      if (job.purpose === "ORPHAN") {
        const liveMat = await prisma.communityMaterial.findFirst({
          where: { storageKey: job.storageKey, status: { not: "PURGED" } },
          select: { id: true },
        });
        const activeRes = await prisma.materialUploadReservation.findFirst({
          where: { stagingKey: job.storageKey, state: "PENDING" },
          select: { id: true },
        });
        if (liveMat || activeRes) {
          await prisma.materialCleanupJob.updateMany({
            where: { id: job.id, status: "CLAIMED", leaseOwner: params.workerId },
            data: {
              status: "DONE",
              completedAt: now,
              lastErrorCode: "LIVE_REFERENCE_SKIPPED",
            },
          });
          continue;
        }
      }

      await params.storage.deleteAllVersionsOfKey(job.storageKey);
      const absent = await params.storage.verifyAllVersionsAbsent(
        job.storageKey
      );
      if (!absent) {
        throw new Error("VERSIONS_STILL_PRESENT");
      }

      await prisma.$transaction(async (tx) => {
        const finalizedJob = await tx.materialCleanupJob.updateMany({
          where: { id: job.id, status: "CLAIMED", leaseOwner: params.workerId },
          data: { status: "DONE", completedAt: now, lastErrorCode: null },
        });
        if (finalizedJob.count !== 1) return;

        // Release ledger bytes exactly once
        if (job.bytes > BigInt(0)) {
          const releaseField =
            job.purpose === "STAGING" ? "pendingBytes" : "activeBytes";
          const ledgerIds = ["global", ...(job.ownerLedgerId ? [job.ownerLedgerId] : [])];
          for (const lid of ledgerIds) {
            const ledger = await tx.materialQuotaLedger.findUnique({
              where: { id: lid },
            });
            if (!ledger) continue;
            const currentVal = ledger[releaseField];
            if (currentVal < job.bytes) {
              throw new Error("QUOTA_MISMATCH");
            }
            await tx.materialQuotaLedger.update({
              where: { id: lid },
              data: { [releaseField]: currentVal - job.bytes },
            });
          }
        }

        if (job.materialId && job.purpose !== "STAGING" && job.purpose !== "ORPHAN") {
          await tx.communityMaterial.updateMany({
            where: {
              id: job.materialId,
              status: { not: "PURGED" },
            },
            data: {
              status: "PURGED",
              retentionState: "EXPIRED",
              cleanupStatus: "purged",
              cleanupNextRetryAt: null,
              purgedAt: now,
              version: { increment: 1 },
            },
          });
        }
      });

      jobsPurged++;
    } catch (err) {
      jobsRetried++;
      const nextRetryAt = new Date(now.getTime() + backoffDelayMs(job.attempts + 1));
      const code = err instanceof Error ? err.message.slice(0, 120) : "CLEANUP_FAILED";
      await prisma.materialCleanupJob
        .updateMany({
          where: { id: job.id, status: "CLAIMED", leaseOwner: params.workerId },
          data: {
            status: "PENDING",
            nextRetryAt,
            lastErrorCode: code,
          },
        })
        .catch(() => {});
    }
  }

  return {
    dryRun,
    expiredReservations,
    expiredMaterialsQueued,
    jobsClaimed,
    jobsPurged,
    jobsRetried,
    elapsedMs: Date.now() - startedAt,
  };
}

export async function reconcileBucketInventory(params: {
  storage: MaterialStorageAdapter;
  prefix: string;
  maxKeys?: number;
}) {
  const versions = await params.storage.listObjectVersions(params.prefix, {
    maxKeys: params.maxKeys ?? 200,
  });
  const distinctKeys = [...new Set(versions.map((v) => v.key))];
  if (distinctKeys.length === 0) {
    return { scannedKeys: 0, orphanKeys: [] as string[] };
  }

  const knownMaterials = await prisma.communityMaterial.findMany({
    where: { storageKey: { in: distinctKeys } },
    select: { storageKey: true },
  });
  const knownReservations = await prisma.materialUploadReservation.findMany({
    where: { stagingKey: { in: distinctKeys } },
    select: { stagingKey: true },
  });
  const knownSet = new Set([
    ...knownMaterials.map((m) => m.storageKey),
    ...knownReservations.map((r) => r.stagingKey),
  ]);

  const orphanKeys = distinctKeys.filter((k) => !knownSet.has(k));
  return {
    scannedKeys: distinctKeys.length,
    orphanKeys,
  };
}
