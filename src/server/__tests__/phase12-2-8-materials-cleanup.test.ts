import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import crypto from "node:crypto";
import { handleCleanupMaterialsCron as cleanupCronGet } from "@/server/materials/cron-auth";
import { prisma } from "@/lib/db";
import {
  reconcileBucketInventory,
  runMaterialsCleanupBatch,
} from "@/server/materials/cleanup";
import { recordExamCompletionEvidence } from "@/server/materials/evidence";
import {
  getClamAvConfigFromEnv,
} from "@/server/materials/scanner/clamav";
import { FakeMaterialScanner } from "@/server/materials/scanner/fake";
import { processPendingScanJobs } from "@/server/materials/scanner/types";
import {
  completeMaterialUpload,
  getSignedDownloadForMaterial,
  initiateMaterialUpload,
  moderateMaterial,
  requestOwnMaterialDeletion,
} from "@/server/materials/service";
import { FakeMaterialStorage } from "@/server/materials/storage/fake";

function makeMinimalPdf(extra = ""): Buffer {
  return Buffer.from(
    `%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\n% ${extra}\n%%EOF\n`,
    "utf8"
  );
}

function isDisposableDb(): boolean {
  const url = process.env.DATABASE_URL ?? "";
  return url.includes("127.0.0.1:55432") || url.includes("localhost:55432");
}

describe("Phase 12.2.8: Cron Auth & ClamAV Config (Unit)", () => {
  it("getClamAvConfigFromEnv fails closed when CLAMD_HOST is missing", () => {
    expect(getClamAvConfigFromEnv({})).toBeNull();
    expect(getClamAvConfigFromEnv({ CLAMD_HOST: "127.0.0.1", CLAMD_PORT: "3310" })).toEqual({
      host: "127.0.0.1",
      port: 3310,
      timeoutMs: 15_000,
    });
  });

  it("cron route returns 503 when CRON_SECRET is unset and 401 on wrong secret", async () => {
    const prev = process.env.CRON_SECRET;
    try {
      delete process.env.CRON_SECRET;
      const res503 = await cleanupCronGet(
        new Request("http://localhost:3000/api/cron/cleanup-materials")
      );
      expect(res503.status).toBe(503);
      expect(res503.headers.get("cache-control")).toBe("private, no-store");

      process.env.CRON_SECRET = "test-cron-secret-12345";
      const res401 = await cleanupCronGet(
        new Request("http://localhost:3000/api/cron/cleanup-materials", {
          headers: { authorization: "Bearer wrong-secret" },
        })
      );
      expect(res401.status).toBe(401);
    } finally {
      if (prev === undefined) delete process.env.CRON_SECRET;
      else process.env.CRON_SECRET = prev;
    }
  });
});

describe("Phase 12.2.8: Isolated DB Evidence, Scanner, Cleanup & Quota", () => {
  const prefix = `p1228_${crypto.randomUUID().slice(0, 8)}`;
  const ownerId = `${prefix}_owner`;
  const adminId = `${prefix}_admin`;
  const authId = `${prefix}_auth`;
  const examId = `${prefix}_exam`;
  const stageId = `${prefix}_stage`;
  const storage = new FakeMaterialStorage();
  const scanner = new FakeMaterialScanner();
  const skipDb = !isDisposableDb();

  beforeAll(async () => {
    if (skipDb) return;
    await prisma.user.createMany({
      data: [
        {
          id: ownerId,
          email: `${ownerId}@example.test`,
          name: "Phase 12.2.8 Owner",
          onboardingCompleted: true,
          role: "user",
        },
        {
          id: adminId,
          email: `${adminId}@example.test`,
          name: "Phase 12.2.8 Admin",
          onboardingCompleted: true,
          role: "admin",
        },
      ],
    });
    await prisma.recruitingAuthority.create({
      data: {
        id: authId,
        code: `${prefix}_GPSC`,
        name: "GPSC",
        portalUrl: "https://gpsc.gujarat.gov.in",
      },
    });
    await prisma.exam.create({
      data: {
        id: examId,
        slug: `${prefix}-exam`,
        title: "GPSC Class 1-2 Cleanup Test",
        authorityId: authId,
      },
    });
    await prisma.examStage.create({
      data: {
        id: stageId,
        examId,
        name: "Prelims",
      },
    });
  });

  afterAll(async () => {
    if (skipDb) return;
    await prisma.materialCleanupJob.deleteMany({
      where: {
        OR: [
          { ownerLedgerId: `user:${ownerId}` },
          { storageKey: { contains: prefix } },
        ],
      },
    });
    await prisma.materialScanJob.deleteMany({
      where: {
        materialId: {
          in: (
            await prisma.communityMaterial.findMany({
              where: { examId },
              select: { id: true },
            })
          ).map((m) => m.id),
        },
      },
    });
    await prisma.examCompletionEvidence.deleteMany({ where: { examId } });
    await prisma.materialModerationEvent.deleteMany({
      where: { material: { examId } },
    });
    await prisma.materialReport.deleteMany({ where: { material: { examId } } });
    await prisma.materialUploadReservation.deleteMany({ where: { examId } });
    await prisma.communityMaterial.deleteMany({ where: { examId } });
    await prisma.materialQuotaLedger.deleteMany({
      where: { id: `user:${ownerId}` },
    });
    await prisma.examStage.deleteMany({ where: { id: stageId } });
    await prisma.exam.deleteMany({ where: { id: examId } });
    await prisma.recruitingAuthority.deleteMany({ where: { id: authId } });
    await prisma.user.deleteMany({ where: { id: { in: [ownerId, adminId] } } });
  });

  it("scans quarantined PDF (CLEAN & EICAR INFECTED), enforces versioned cleanup, and reconciles orphans", async () => {
    if (skipDb) return;
    const t0 = new Date("2026-12-17T10:00:00.000Z");

    // 1. Clean PDF -> QUARANTINED -> scan -> PENDING_REVIEW -> APPROVE -> owner delete -> PURGED
    const cleanPdf = makeMinimalPdf(`${prefix}_clean`);
    const init1 = await initiateMaterialUpload({
      ownerId,
      examId,
      stageId,
      title: "Clean Polity Notes",
      description: null,
      category: "NOTES",
      language: "EN",
      declaredBytes: cleanPdf.byteLength,
      idempotencyKey: `${prefix}_k1`,
      storage,
      now: t0,
    });
    const res1 = await prisma.materialUploadReservation.findUniqueOrThrow({
      where: { id: init1.reservationId },
    });
    await storage.putObject(res1.stagingKey, cleanPdf);
    await completeMaterialUpload({
      reservationId: init1.reservationId,
      ownerId,
      storage,
      now: t0,
    });

    const scanRes1 = await processPendingScanJobs({
      scanner,
      storage,
      workerId: "w1",
      now: new Date(t0.getTime() + 1000),
    });
    expect(scanRes1.clean).toBe(1);

    const mat1AfterScan = await prisma.communityMaterial.findUniqueOrThrow({
      where: { publicId: init1.materialId },
    });
    expect(mat1AfterScan.status).toBe("PENDING_REVIEW");
    expect(mat1AfterScan.scanVerdict).toBe("CLEAN");
    expect(mat1AfterScan.scannedSha256).toBe(mat1AfterScan.sha256);

    const approved = await moderateMaterial({
      publicId: init1.materialId,
      actorId: adminId,
      action: "APPROVE",
      reasonCode: null,
      storage,
      now: new Date(t0.getTime() + 2000),
    });
    expect(approved.status).toBe("APPROVED");

    // Download works
    const dl = await getSignedDownloadForMaterial({
      publicId: init1.materialId,
      storage,
      now: new Date(t0.getTime() + 3000),
    });
    expect(dl.url).toContain("fake-b2.local");

    // Owner deletes -> DELETE_PENDING -> cleanup batch purges all versions & releases ledger once
    await requestOwnMaterialDeletion({
      publicId: init1.materialId,
      ownerId,
    });

    const futureAfterStaging = new Date(Date.now() + 30 * 60_000);
    const batch1 = await runMaterialsCleanupBatch({
      storage,
      workerId: "cleanup-1",
      now: futureAfterStaging,
    });
    expect(batch1.jobsPurged).toBeGreaterThanOrEqual(1);

    const mat1Purged = await prisma.communityMaterial.findUniqueOrThrow({
      where: { publicId: init1.materialId },
    });
    expect(mat1Purged.status).toBe("PURGED");
    expect(await storage.verifyAllVersionsAbsent(mat1Purged.storageKey)).toBe(true);

    // Repeated batch run does not fail or double-decrement ledger
    const batchRepeat = await runMaterialsCleanupBatch({
      storage,
      workerId: "cleanup-2",
      now: futureAfterStaging,
    });
    expect(batchRepeat.jobsPurged).toBe(0);

    const ledgerAfter = await prisma.materialQuotaLedger.findUniqueOrThrow({
      where: { id: `user:${ownerId}` },
    });
    expect(ledgerAfter.activeBytes).toBe(BigInt(0));

    // 2. EICAR test signature -> INFECTED -> HIDDEN + queued for cleanup
    const eicarPdf = makeMinimalPdf(
      "X5O!P%@AP[4\\PZX54(P^)7CC)7}$EICAR-STANDARD-ANTIVIRUS-TEST-FILE!$H+H*"
    );
    const init2 = await initiateMaterialUpload({
      ownerId,
      examId,
      stageId,
      title: "EICAR Test Fixture",
      description: null,
      category: "NOTES",
      language: "EN",
      declaredBytes: eicarPdf.byteLength,
      idempotencyKey: `${prefix}_k2`,
      storage,
      now: t0,
    });
    const res2 = await prisma.materialUploadReservation.findUniqueOrThrow({
      where: { id: init2.reservationId },
    });
    await storage.putObject(res2.stagingKey, eicarPdf);
    await completeMaterialUpload({
      reservationId: init2.reservationId,
      ownerId,
      storage,
      now: t0,
    });

    const scanRes2 = await processPendingScanJobs({
      scanner,
      storage,
      workerId: "w2",
      now: new Date(t0.getTime() + 1000),
    });
    expect(scanRes2.infected).toBe(1);

    const mat2 = await prisma.communityMaterial.findUniqueOrThrow({
      where: { publicId: init2.materialId },
    });
    expect(mat2.status).toBe("HIDDEN");
    expect(mat2.scanVerdict).toBe("INFECTED");

    // 3. Orphan reconciliation detects untracked objects without deleting them
    const orphanKey = `sealed/${prefix}_orphan.pdf`;
    await storage.putObject(orphanKey, cleanPdf);
    const recon = await reconcileBucketInventory({
      storage,
      prefix: `sealed/${prefix}`,
    });
    expect(recon.orphanKeys).toContain(orphanKey);
    await storage.deleteAllVersionsOfKey(orphanKey);
  });

  it("recomputes material expiry on completion evidence and immediately expires past-due materials", async () => {
    if (skipDb) return;
    const t0 = new Date("2026-12-17T10:00:00.000Z");
    const pdf = makeMinimalPdf(`${prefix}_ev`);
    const init = await initiateMaterialUpload({
      ownerId,
      examId,
      stageId,
      title: "Evidence Expiry Test Notes",
      description: null,
      category: "NOTES",
      language: "EN",
      declaredBytes: pdf.byteLength,
      idempotencyKey: `${prefix}_ev_k`,
      storage,
      now: t0,
    });
    const res = await prisma.materialUploadReservation.findUniqueOrThrow({
      where: { id: init.reservationId },
    });
    await storage.putObject(res.stagingKey, pdf);
    await completeMaterialUpload({
      reservationId: init.reservationId,
      ownerId,
      storage,
      now: t0,
    });

    // Record confirmed completion in the past => immediately EXPIRED & queued for cleanup
    const ev = await recordExamCompletionEvidence({
      examId,
      stageId,
      authority: "GPSC",
      evidenceType: "RESULT_FINAL",
      state: "CONFIRMED",
      completedAt: new Date("2026-12-10T18:29:59.999Z"),
      completedDateIso: "2026-12-10",
      isDateOnly: true,
      sourceUrl: "https://gpsc.gujarat.gov.in/final-result",
      reviewerId: adminId,
      now: new Date("2026-12-17T12:00:00.000Z"),
    });
    expect(ev.expiredCount).toBeGreaterThanOrEqual(1);

    const updated = await prisma.communityMaterial.findUniqueOrThrow({
      where: { publicId: init.materialId },
    });
    expect(updated.status).toBe("EXPIRED");
    expect(updated.evidenceRevision).toBe(ev.revision);
  });
});
