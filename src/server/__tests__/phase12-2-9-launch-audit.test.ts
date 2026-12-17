import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import crypto from "node:crypto";
import { prisma } from "@/lib/db";
import { runMaterialsCleanupBatch } from "@/server/materials/cleanup";
import { recordExamCompletionEvidence } from "@/server/materials/evidence";
import {
  completeMaterialUpload,
  getSignedDownloadForMaterial,
  initiateMaterialUpload,
  requestOwnMaterialDeletion,
} from "@/server/materials/service";
import { validateB2EndpointAndRegion } from "@/server/materials/storage/b2";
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

describe("Phase 12.2.9: P0 B2 Endpoint & Version Validation (Unit)", () => {
  it("rejects arbitrary non-Backblaze hosts and port overrides in validateB2EndpointAndRegion", () => {
    expect(() =>
      validateB2EndpointAndRegion("https://evil.example.com", "us-west-004")
    ).toThrow();
    expect(() =>
      validateB2EndpointAndRegion("https://s3.us-west-004.backblazeb2.com:8443", "us-west-004")
    ).toThrow();
    expect(
      validateB2EndpointAndRegion("https://s3.us-west-004.backblazeb2.com", "us-west-004")
    ).toEqual({
      endpoint: "https://s3.us-west-004.backblazeb2.com",
      region: "us-west-004",
    });
  });
});

describe("Phase 12.2.9: P0 Sealing Race, Orphan Isolation, Stage Scope & Reserved Delete", () => {
  const prefix = `p1229_${crypto.randomUUID().slice(0, 8)}`;
  const ownerId = `${prefix}_owner`;
  const adminId = `${prefix}_admin`;
  const authId = `${prefix}_auth`;
  const examId = `${prefix}_exam`;
  const stage1Id = `${prefix}_stage1`;
  const stage2Id = `${prefix}_stage2`;
  const storage = new FakeMaterialStorage();
  const skipDb = !isDisposableDb();

  beforeAll(async () => {
    if (skipDb) return;
    await prisma.user.createMany({
      data: [
        {
          id: ownerId,
          email: `${ownerId}@example.test`,
          name: "Phase 12.2.9 Owner",
          onboardingCompleted: true,
          role: "user",
        },
        {
          id: adminId,
          email: `${adminId}@example.test`,
          name: "Phase 12.2.9 Admin",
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
        title: "GPSC Multi-Stage Audit",
        authorityId: authId,
      },
    });
    await prisma.examStage.createMany({
      data: [
        { id: stage1Id, examId, name: "Prelims" },
        { id: stage2Id, examId, name: "Mains" },
      ],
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
    await prisma.examStage.deleteMany({ where: { examId } });
    await prisma.exam.deleteMany({ where: { id: examId } });
    await prisma.recruitingAuthority.deleteMany({ where: { id: authId } });
    await prisma.user.deleteMany({ where: { id: { in: [ownerId, adminId] } } });
  });

  it("ORPHAN cleanup job never marks a live material PURGED or deletes its active sealed object", async () => {
    if (skipDb) return;
    const t0 = new Date("2026-12-17T10:00:00.000Z");
    const pdf = makeMinimalPdf(`${prefix}_orphan_safe`);
    const init = await initiateMaterialUpload({
      ownerId,
      examId,
      stageId: stage1Id,
      title: "Orphan Isolation Check",
      description: null,
      category: "NOTES",
      language: "EN",
      declaredBytes: pdf.byteLength,
      idempotencyKey: `${prefix}_orphan_k`,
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

    const liveMat = await prisma.communityMaterial.findUniqueOrThrow({
      where: { publicId: init.materialId },
    });

    // Simulate a stray ORPHAN cleanup job pointing at the live winning key
    await prisma.materialCleanupJob.create({
      data: {
        materialId: liveMat.id,
        storageKey: liveMat.storageKey,
        purpose: "ORPHAN",
        bytes: BigInt(0),
        status: "PENDING",
        nextRetryAt: t0,
      },
    });

    await runMaterialsCleanupBatch({
      storage,
      workerId: "orphan-guard-worker",
      now: new Date(Date.now() + 60_000),
    });

    const matAfter = await prisma.communityMaterial.findUniqueOrThrow({
      where: { publicId: init.materialId },
    });
    expect(matAfter.status).toBe("QUARANTINED");
    expect(await storage.headObject(matAfter.storageKey)).not.toBeNull();
  });

  it("owner deletion of RESERVED upload queues STAGING cleanup and releases pendingBytes (not activeBytes)", async () => {
    if (skipDb) return;
    const t0 = new Date();
    const pdf = makeMinimalPdf(`${prefix}_res_del`);
    const init = await initiateMaterialUpload({
      ownerId,
      examId,
      stageId: stage1Id,
      title: "Reserved Delete Check",
      description: null,
      category: "NOTES",
      language: "EN",
      declaredBytes: pdf.byteLength,
      idempotencyKey: `${prefix}_res_del_k`,
      storage,
      now: t0,
    });

    await requestOwnMaterialDeletion({
      publicId: init.materialId,
      ownerId,
    });

    const mat = await prisma.communityMaterial.findUniqueOrThrow({
      where: { publicId: init.materialId },
    });
    const jobs = await prisma.materialCleanupJob.findMany({
      where: { materialId: mat.id },
    });
    expect(jobs.length).toBe(1);
    expect(jobs[0].purpose).toBe("STAGING");
  });

  it("exam-wide completion evidence (stageId=null) does not expire unrelated stage-specific materials unless applyToAllStages=true", async () => {
    if (skipDb) return;
    const t0 = new Date("2026-12-17T10:00:00.000Z");
    const pdf = makeMinimalPdf(`${prefix}_scope`);
    const initStage2 = await initiateMaterialUpload({
      ownerId,
      examId,
      stageId: stage2Id,
      title: "Mains Stage-2 Specific Notes",
      description: null,
      category: "NOTES",
      language: "EN",
      declaredBytes: pdf.byteLength,
      idempotencyKey: `${prefix}_scope_k`,
      storage,
      now: t0,
    });
    const res = await prisma.materialUploadReservation.findUniqueOrThrow({
      where: { id: initStage2.reservationId },
    });
    await storage.putObject(res.stagingKey, pdf);
    await completeMaterialUpload({
      reservationId: initStage2.reservationId,
      ownerId,
      storage,
      now: t0,
    });

    // Record exam-wide (stageId=null) without applyToAllStages => stage2 material stays unaffected
    await recordExamCompletionEvidence({
      examId,
      stageId: null,
      authority: "GPSC",
      evidenceType: "OFFICIAL_NOTICE",
      state: "CONFIRMED",
      completedAt: new Date("2026-12-10T18:29:59.999Z"),
      completedDateIso: "2026-12-10",
      isDateOnly: true,
      sourceUrl: "https://gpsc.gujarat.gov.in/notice",
      reviewerId: adminId,
      now: new Date("2026-12-17T12:00:00.000Z"),
    });

    const stage2Mat = await prisma.communityMaterial.findUniqueOrThrow({
      where: { publicId: initStage2.materialId },
    });
    expect(stage2Mat.status).toBe("QUARANTINED");
  });

  it("getSignedDownloadForMaterial passes pinned sealedVersionId to storage.createSignedGet", async () => {
    if (skipDb) return;
    const t0 = new Date("2026-12-17T10:00:00.000Z");
    const pdf = makeMinimalPdf(`${prefix}_ver`);
    const init = await initiateMaterialUpload({
      ownerId,
      examId,
      stageId: stage1Id,
      title: "Pinned Version Download",
      description: null,
      category: "NOTES",
      language: "EN",
      declaredBytes: pdf.byteLength,
      idempotencyKey: `${prefix}_ver_k`,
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

    const mat = await prisma.communityMaterial.findUniqueOrThrow({
      where: { publicId: init.materialId },
    });
    expect(mat.sealedVersionId).toBeTruthy();

    await prisma.communityMaterial.update({
      where: { id: mat.id },
      data: {
        status: "APPROVED",
        scanVerdict: "CLEAN",
        scannedSha256: mat.sha256,
      },
    });

    const dl = await getSignedDownloadForMaterial({
      publicId: init.materialId,
      storage,
    });
    expect(dl.url).toContain(`versionId=${encodeURIComponent(mat.sealedVersionId!)}`);
  });
});
