import crypto from "node:crypto";
import { prisma } from "@/lib/db";
import { MATERIALS_POLICY } from "@/server/materials/policy";
import { assertMaterialTransition } from "@/server/materials/state-machine";
import type { MaterialStorageAdapter } from "@/server/materials/storage/types";

export interface ScanResult {
  verdict: "CLEAN" | "INFECTED" | "SCAN_FAILED";
  engine: string;
  signatureVersion: string;
  scannedSha256: string;
  reason?: string;
}

export interface MaterialScannerAdapter {
  scanBuffer(bytes: Buffer, expectedSha256: string): Promise<ScanResult>;
}

export async function processPendingScanJobs(params: {
  scanner: MaterialScannerAdapter;
  storage: MaterialStorageAdapter;
  workerId: string;
  limit?: number;
  now?: Date;
}) {
  const now = params.now ?? new Date();
  const limit = Math.min(20, Math.max(1, params.limit ?? 10));
  const leaseUntil = new Date(now.getTime() + 120_000);

  const candidates = await prisma.materialScanJob.findMany({
    where: {
      OR: [
        { status: "PENDING", nextRetryAt: { lte: now } },
        { status: "CLAIMED", leaseExpiresAt: { lt: now } },
      ],
    },
    orderBy: [{ nextRetryAt: "asc" }, { createdAt: "asc" }],
    take: limit,
  });

  let scanned = 0;
  let clean = 0;
  let infected = 0;
  let failed = 0;

  for (const job of candidates) {
    const claimed = await prisma.materialScanJob.updateMany({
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

    scanned++;
    try {
      const mat = await prisma.communityMaterial.findUnique({
        where: { id: job.materialId },
      });
      if (
        !mat ||
        mat.status === "DELETE_PENDING" ||
        mat.status === "PURGED" ||
        mat.status === "EXPIRED"
      ) {
        await prisma.materialScanJob.update({
          where: { id: job.id },
          data: { status: "DONE", completedAt: now, lastErrorCode: "SKIPPED_TERMINAL" },
        });
        continue;
      }

      const bytes = await params.storage.readBoundedBytes(
        job.storageKey,
        MATERIALS_POLICY.maxFileBytes,
        job.sealedVersionId
      );
      const actualSha = crypto.createHash("sha256").update(bytes).digest("hex");
      if (actualSha !== job.expectedSha256 || actualSha !== mat.sha256) {
        throw new Error("SHA256_MISMATCH_BEFORE_SCAN");
      }

      const result = await params.scanner.scanBuffer(bytes, actualSha);

      await prisma.$transaction(async (tx) => {
        const current = await tx.communityMaterial.findUnique({
          where: { id: mat.id },
        });
        if (!current || current.version !== mat.version) {
          throw new Error("CONCURRENT_STATE_CHANGE");
        }

        if (result.verdict === "CLEAN") {
          assertMaterialTransition(current.status, "PENDING_REVIEW", "CLEAN");
          await tx.communityMaterial.updateMany({
            where: { id: current.id, version: current.version },
            data: {
              status: "PENDING_REVIEW",
              scanVerdict: "CLEAN",
              scannedAt: now,
              scannerEngine: result.engine,
              scannerSignatureVersion: result.signatureVersion,
              scannedSha256: result.scannedSha256,
              version: { increment: 1 },
            },
          });
          clean++;
        } else if (result.verdict === "INFECTED") {
          assertMaterialTransition(current.status, "HIDDEN", "INFECTED");
          await tx.communityMaterial.updateMany({
            where: { id: current.id, version: current.version },
            data: {
              status: "HIDDEN",
              scanVerdict: "INFECTED",
              scannedAt: now,
              scannerEngine: result.engine,
              scannerSignatureVersion: result.signatureVersion,
              scannedSha256: result.scannedSha256,
              moderationReasonCode: "MALWARE_DETECTED",
              cleanupStatus: "queued_infected",
              cleanupNextRetryAt: now,
              version: { increment: 1 },
            },
          });
          await tx.materialCleanupJob.create({
            data: {
              materialId: current.id,
              storageKey: current.storageKey,
              versionId: current.sealedVersionId,
              purpose: "INFECTED",
              bytes: BigInt(current.actualBytes ?? current.declaredBytes),
              ownerLedgerId: current.uploaderId ? `user:${current.uploaderId}` : null,
              status: "PENDING",
              nextRetryAt: now,
            },
          });
          infected++;
        } else {
          await tx.communityMaterial.updateMany({
            where: { id: current.id, version: current.version },
            data: {
              scanVerdict: "SCAN_FAILED",
              scannedAt: now,
              scannerEngine: result.engine,
              scannerSignatureVersion: result.signatureVersion,
              version: { increment: 1 },
            },
          });
          failed++;
        }

        await tx.materialScanJob.updateMany({
          where: { id: job.id, status: "CLAIMED", leaseOwner: params.workerId },
          data: {
            status: result.verdict === "SCAN_FAILED" ? "PENDING" : "DONE",
            completedAt: result.verdict === "SCAN_FAILED" ? null : now,
            nextRetryAt:
              result.verdict === "SCAN_FAILED"
                ? new Date(now.getTime() + 10 * 60_000)
                : now,
            lastErrorCode: result.reason ?? null,
          },
        });
      });
    } catch (err) {
      failed++;
      const msg = err instanceof Error ? err.message.slice(0, 120) : "SCAN_ERROR";
      await prisma.materialScanJob
        .updateMany({
          where: { id: job.id, status: "CLAIMED", leaseOwner: params.workerId },
          data: {
            status: "PENDING",
            nextRetryAt: new Date(now.getTime() + 10 * 60_000),
            lastErrorCode: msg,
          },
        })
        .catch(() => {});
    }
  }

  return { scanned, clean, infected, failed };
}
