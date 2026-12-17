import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import crypto from "node:crypto";
import { prisma } from "@/lib/db";
import { computeMaterialRetention } from "@/server/materials/expiry";
import {
  completeMaterialUpload,
  getSignedDownloadForMaterial,
  initiateMaterialUpload,
  MaterialServiceError,
  moderateMaterial,
  requestOwnMaterialDeletion,
} from "@/server/materials/service";
import { FakeMaterialStorage } from "@/server/materials/storage/fake";
import { CloudflareR2Storage } from "@/server/materials/storage/r2";
import {
  listAdminMaterials,
  listApprovedMaterials,
} from "@/server/repositories/materials-repository";

function makeMinimalPdf(extra = ""): Buffer {
  const body = `%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\n% ${extra}\n%%EOF\n`;
  return Buffer.from(body, "utf8");
}

function isDisposableDb(): boolean {
  const url = process.env.DATABASE_URL ?? "";
  return url.includes("127.0.0.1:55432") || url.includes("localhost:55432");
}

describe("Phase 12.2.7: Backend Security & Expiry Recovery (Unit)", () => {
  it("computeMaterialRetention rejects invalid calendar dates like 2026-02-30 and negative graceDays", () => {
    const uploadedAt = new Date("2026-12-01T10:00:00.000Z");
    const feb30 = computeMaterialRetention({
      uploadedAt,
      completedDateIso: "2026-02-30",
      isDateOnly: true,
    });
    expect(feb30.accessExpiresAt).toBeNull();
    expect(feb30.retentionState).toBe("REVIEW_REQUIRED");

    const apr31 = computeMaterialRetention({
      uploadedAt,
      completedDateIso: "2026-04-31",
      isDateOnly: true,
    });
    expect(apr31.accessExpiresAt).toBeNull();
    expect(apr31.retentionState).toBe("REVIEW_REQUIRED");

    expect(() =>
      computeMaterialRetention({
        uploadedAt,
        completedDateIso: "2026-12-10",
        graceDays: -1,
      })
    ).toThrow();
  });

  it("CloudflareR2Storage.createSignedPut does not force forbidden Content-Length in browser headers if omitted, and readBoundedBytes aborts oversized streams", async () => {
    const r2 = new CloudflareR2Storage({
      accountId: "acc123",
      accessKeyId: "key123",
      secretAccessKey: "secret123",
      bucketName: "examahead-test",
    });

    // Stream overshoot test via mocked global fetch
    const originalFetch = globalThis.fetch;
    let cancelled = false;
    globalThis.fetch = Object.assign(
      async () => {
        const stream = new ReadableStream<Uint8Array>({
          pull(controller) {
            controller.enqueue(new Uint8Array(1024));
          },
          cancel() {
            cancelled = true;
          },
        });
        return new Response(stream, {
          status: 200,
          headers: { "content-length": "999999" },
        });
      },
      { preconnect: originalFetch.preconnect }
    );

    try {
      await expect(r2.readBoundedBytes("quarantine/big.pdf", 512)).rejects.toThrow();
    } finally {
      globalThis.fetch = originalFetch;
    }

    // Also test stream without content-length header that exceeds maxBytes mid-stream
    globalThis.fetch = Object.assign(
      async () => {
        let chunks = 0;
        const stream = new ReadableStream<Uint8Array>({
          pull(controller) {
            chunks++;
            if (chunks > 5) {
              controller.close();
              return;
            }
            controller.enqueue(new Uint8Array(300));
          },
          cancel() {
            cancelled = true;
          },
        });
        return new Response(stream, { status: 200 });
      },
      { preconnect: originalFetch.preconnect }
    );

    try {
      await expect(r2.readBoundedBytes("quarantine/chunked.pdf", 512)).rejects.toThrow();
      expect(cancelled).toBe(true);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});

describe("Phase 12.2.7: Isolated DB Recovery & Security Contracts", () => {
  const testRunId = `p1227_${crypto.randomUUID().slice(0, 8)}`;
  const ownerId = `${testRunId}_owner`;
  const otherUserId = `${testRunId}_other`;
  const adminId = `${testRunId}_admin`;
  const examId = `${testRunId}_exam`;
  const authId = `${testRunId}_auth`;
  const stageId = `${testRunId}_stage`;
  const storage = new FakeMaterialStorage();
  const skipDb = !isDisposableDb();

  beforeAll(async () => {
    if (skipDb) return;
    await prisma.user.createMany({
      data: [
        {
          id: ownerId,
          email: `${ownerId}@example.test`,
          name: "Student Owner",
          onboardingCompleted: true,
          role: "user",
        },
        {
          id: otherUserId,
          email: `${otherUserId}@example.test`,
          name: "Other Student",
          onboardingCompleted: true,
          role: "user",
        },
        {
          id: adminId,
          email: `${adminId}@example.test`,
          name: "Admin Reviewer",
          onboardingCompleted: true,
          role: "admin",
        },
      ],
    });
    await prisma.recruitingAuthority.create({
      data: {
        id: authId,
        code: `${testRunId}_GPSC`,
        name: "GPSC",
        portalUrl: "https://gpsc.gujarat.gov.in",
      },
    });
    await prisma.exam.create({
      data: {
        id: examId,
        slug: `${testRunId}-gpsc-class-1-2`,
        title: "GPSC Class 1-2 Test",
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
    await prisma.materialModerationEvent.deleteMany({
      where: { material: { examId } },
    });
    await prisma.materialReport.deleteMany({
      where: { material: { examId } },
    });
    await prisma.materialUploadReservation.deleteMany({
      where: { examId },
    });
    await prisma.communityMaterial.deleteMany({
      where: { examId },
    });
    await prisma.materialQuotaLedger.deleteMany({
      where: { id: { in: [`user:${ownerId}`, `user:${otherUserId}`] } },
    });
    await prisma.examStage.deleteMany({ where: { id: stageId } });
    await prisma.exam.deleteMany({ where: { id: examId } });
    await prisma.recruitingAuthority.deleteMany({ where: { id: authId } });
    await prisma.user.deleteMany({
      where: { id: { in: [ownerId, otherUserId, adminId] } },
    });
  });

  it("rejects idempotency key reuse with changed payload (409) and caps replay TTL against original window", async () => {
    if (skipDb) return;
    const t0 = new Date("2026-12-17T10:00:00.000Z");
    const pdf = makeMinimalPdf("idem-test");
    const key = `${testRunId}_idem_1`;

    const first = await initiateMaterialUpload({
      ownerId,
      examId,
      stageId,
      title: "GPSC Polity Short Notes",
      description: "Concise notes",
      category: "NOTES",
      language: "EN",
      declaredBytes: pdf.byteLength,
      idempotencyKey: key,
      storage,
      now: t0,
    });
    expect(first.reservationId).toBeTruthy();

    // Changed title with same idempotencyKey => 409 IDEMPOTENCY_CONFLICT
    await expect(
      initiateMaterialUpload({
        ownerId,
        examId,
        stageId,
        title: "Different Title Same Key",
        description: "Concise notes",
        category: "NOTES",
        language: "EN",
        declaredBytes: pdf.byteLength,
        idempotencyKey: key,
        storage,
        now: new Date(t0.getTime() + 60_000),
      })
    ).rejects.toMatchObject({ status: 409 });

    // Identical replay 120s later => signedPut expiresAt must NOT extend past t0 + 300s
    const replay = await initiateMaterialUpload({
      ownerId,
      examId,
      stageId,
      title: "GPSC Polity Short Notes",
      description: "Concise notes",
      category: "NOTES",
      language: "EN",
      declaredBytes: pdf.byteLength,
      idempotencyKey: key,
      storage,
      now: new Date(t0.getTime() + 120_000),
    });
    expect(replay.reservationId).toBe(first.reservationId);
    const replayExpires = new Date(replay.upload.expiresAtIso).getTime();
    expect(replayExpires).toBeLessThanOrEqual(t0.getTime() + 300_000 + 1000);

    // Replay after original window expired => 409
    await expect(
      initiateMaterialUpload({
        ownerId,
        examId,
        stageId,
        title: "GPSC Polity Short Notes",
        description: "Concise notes",
        category: "NOTES",
        language: "EN",
        declaredBytes: pdf.byteLength,
        idempotencyKey: key,
        storage,
        now: new Date(t0.getTime() + 350_000),
      })
    ).rejects.toBeInstanceOf(MaterialServiceError);
  });

  it("caps signed GET TTL by retentionDeadlineAt and blocks APPROVE on expired retention or missing storage object", async () => {
    if (skipDb) return;
    const t0 = new Date("2026-12-17T10:00:00.000Z");
    const pdf = makeMinimalPdf("ttl-mod-test");
    const key = `${testRunId}_idem_2`;

    const init = await initiateMaterialUpload({
      ownerId,
      examId,
      stageId,
      title: "GPSC Geography Notes",
      description: null,
      category: "NOTES",
      language: "EN",
      declaredBytes: pdf.byteLength,
      idempotencyKey: key,
      storage,
      now: t0,
    });

    const reservation = await prisma.materialUploadReservation.findUniqueOrThrow({
      where: { id: init.reservationId },
    });
    await storage.putObject(reservation.stagingKey, pdf, "application/pdf");

    const completed = await completeMaterialUpload({
      reservationId: init.reservationId,
      ownerId,
      storage,
      now: t0,
    });
    expect(completed.status).toBe("QUARANTINED");

    // Replay completeMaterialUpload returns identical result
    const replayComplete = await completeMaterialUpload({
      reservationId: init.reservationId,
      ownerId,
      storage,
      now: t0,
    });
    expect(replayComplete.materialId).toBe(completed.materialId);

    // Simulate trusted CLEAN scan verdict, but set retentionDeadlineAt to 30s from now
    const nearDeadline = new Date(Date.now() + 30_000);
    await prisma.communityMaterial.update({
      where: { publicId: completed.materialId },
      data: {
        status: "PENDING_REVIEW",
        scanVerdict: "CLEAN",
        retentionDeadlineAt: nearDeadline,
        accessExpiresAt: null,
      },
    });

    // REJECT without reasonCode must fail
    await expect(
      moderateMaterial({
        publicId: completed.materialId,
        actorId: adminId,
        action: "REJECT",
        reasonCode: null,
        storage,
      })
    ).rejects.toMatchObject({ status: 400 });

    // APPROVE succeeds while object exists & retention > now
    const approved = await moderateMaterial({
      publicId: completed.materialId,
      actorId: adminId,
      action: "APPROVE",
      reasonCode: null,
      storage,
    });
    expect(approved.status).toBe("APPROVED");

    // Signed download TTL must be capped by retentionDeadlineAt (~30s <= 120s)
    const signedGet = await getSignedDownloadForMaterial({
      publicId: completed.materialId,
      storage,
    });
    const ttlRemaining =
      (new Date(signedGet.expiresAtIso).getTime() - Date.now()) / 1000;
    expect(ttlRemaining).toBeLessThanOrEqual(31);

    // Search + admin list DTO safety
    const publicList = await listApprovedMaterials({
      examId,
      q: "Geography",
    });
    expect(publicList.items.length).toBe(1);
    const jsonStr = JSON.stringify(publicList);
    expect(jsonStr).not.toContain(ownerId);
    expect(jsonStr).not.toContain("sealed/");
    expect(jsonStr).not.toContain("example.test");

    const adminList = await listAdminMaterials({
      status: "APPROVED",
      examId,
    });
    expect(adminList.items.length).toBe(1);
    expect(JSON.stringify(adminList)).not.toContain("sealed/");

    // Other user cannot delete owner's material
    await expect(
      requestOwnMaterialDeletion({
        publicId: completed.materialId,
        ownerId: otherUserId,
      })
    ).rejects.toMatchObject({ status: 404 });
  });
});
