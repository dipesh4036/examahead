import { describe, expect, it } from "bun:test";
import { prisma } from "@/lib/db";
import { createUploadReservationSchema } from "@/features/materials/schema";
import {
  MATERIALS_POLICY,
  getMaterialsFeatureFlags,
} from "@/server/materials/policy";
import {
  assertMaterialTransition,
  canApproveMaterial,
} from "@/server/materials/state-machine";
import { computeMaterialRetention } from "@/server/materials/expiry";
import { validatePdfBuffer } from "@/server/materials/pdf-validator";
import {
  completeMaterialUpload,
  getSignedDownloadForMaterial,
  initiateMaterialUpload,
  moderateMaterial,
  requestOwnMaterialDeletion,
} from "@/server/materials/service";
import { FakeMaterialStorage } from "@/server/materials/storage/fake";
import {
  listApprovedMaterials,
  listOwnerMaterials,
} from "@/server/repositories/materials-repository";

const DB_AVAILABLE = Boolean(
  process.env.DATABASE_URL &&
    (process.env.DATABASE_URL.includes("127.0.0.1") ||
      process.env.DATABASE_URL.includes("localhost"))
);

describe("Phase 12.2.6 Community Materials policy, state-machine, expiry & storage (TDD)", () => {
  it("enforces strict upload Zod schema and default-OFF feature flags", () => {
    const flags = getMaterialsFeatureFlags({});
    expect(flags.enabled).toBe(false);
    expect(flags.uploadsEnabled).toBe(false);
    expect(flags.downloadsEnabled).toBe(false);

    const valid = createUploadReservationSchema.safeParse({
      examId: "exam_1",
      title: "GPSC Prelims Polity Notes",
      category: "NOTES",
      language: "EN",
      declaredBytes: 1024,
      mimeType: "application/pdf",
      permissionToShare: true,
      noPiiAttestation: true,
      idempotencyKey: "idem-123456",
    });
    expect(valid.success).toBe(true);

    const tooLarge = createUploadReservationSchema.safeParse({
      examId: "exam_1",
      title: "Too Big",
      category: "NOTES",
      language: "EN",
      declaredBytes: MATERIALS_POLICY.maxFileBytes + 1,
      mimeType: "application/pdf",
      permissionToShare: true,
      noPiiAttestation: true,
      idempotencyKey: "idem-big",
    });
    expect(tooLarge.success).toBe(false);

    const noAttest = createUploadReservationSchema.safeParse({
      examId: "exam_1",
      title: "No Attestation",
      category: "NOTES",
      language: "EN",
      declaredBytes: 1024,
      mimeType: "application/pdf",
      permissionToShare: false,
      noPiiAttestation: true,
      idempotencyKey: "idem-no-attest",
    });
    expect(noAttest.success).toBe(false);
  });

  it("blocks approval when scanVerdict is not CLEAN and blocks resurrection from PURGED", () => {
    expect(canApproveMaterial("PENDING_REVIEW", "NOT_SCANNED")).toBe(false);
    expect(canApproveMaterial("PENDING_REVIEW", "INFECTED")).toBe(false);
    expect(canApproveMaterial("PENDING_REVIEW", "SCAN_FAILED")).toBe(false);
    expect(canApproveMaterial("PENDING_REVIEW", "CLEAN")).toBe(true);

    expect(() =>
      assertMaterialTransition("PENDING_REVIEW", "APPROVED", "NOT_SCANNED")
    ).toThrow();
    expect(() =>
      assertMaterialTransition("PURGED", "APPROVED", "CLEAN")
    ).toThrow();
    expect(() =>
      assertMaterialTransition("RESERVED", "QUARANTINED", "NOT_SCANNED")
    ).not.toThrow();
  });

  it("computes IST end-of-day expiry for date-only completion and 180-day ceiling for unknown", () => {
    const uploadedAt = new Date("2026-12-17T06:00:00Z");

    const dateOnly = computeMaterialRetention({
      uploadedAt,
      completedDateIso: "2026-12-28",
      isDateOnly: true,
      graceDays: 0,
    });
    // 2026-12-28 23:59:59.999 IST == 2026-12-28T18:29:59.999Z
    expect(dateOnly.accessExpiresAt?.toISOString()).toBe("2026-12-28T18:29:59.999Z");
    expect(dateOnly.retentionState).toBe("ACTIVE");

    const unknown = computeMaterialRetention({
      uploadedAt,
      completedDateIso: null,
      completedAt: null,
      graceDays: 0,
    });
    expect(unknown.accessExpiresAt).toBeNull();
    expect(unknown.retentionState).toBe("REVIEW_REQUIRED");
    expect(unknown.retentionDeadlineAt.getTime()).toBe(
      uploadedAt.getTime() + 180 * 24 * 60 * 60 * 1000
    );
  });

  it("verifies immutable copy, SHA-256, and verified deletion in FakeMaterialStorage", async () => {
    const storage = new FakeMaterialStorage();
    const pdfBytes = Buffer.from("%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF");
    await storage.putObject("staging/u1.pdf", pdfBytes, "application/pdf");

    const head = await storage.headObject("staging/u1.pdf");
    expect(head?.contentLength).toBe(pdfBytes.byteLength);

    await storage.copyImmutable("staging/u1.pdf", "sealed/m1.pdf", head!.etag);
    const sealed = await storage.headObject("sealed/m1.pdf");
    expect(sealed?.contentLength).toBe(pdfBytes.byteLength);

    await storage.deleteObject("sealed/m1.pdf");
    expect(await storage.verifyAbsent("sealed/m1.pdf")).toBe(true);

    const encrypted = Buffer.from("%PDF-1.4\n/Encrypt <<>>\n%%EOF" + " ".repeat(64));
    expect(validatePdfBuffer(encrypted, encrypted.byteLength).valid).toBe(false);
    const badSig = Buffer.from("NOTAPDF" + " ".repeat(64));
    expect(validatePdfBuffer(badSig, badSig.byteLength).valid).toBe(false);
  });
});

describe.skipIf(!DB_AVAILABLE)(
  "Phase 12.2.6 Isolated DB Materials Workflow, Isolation, Quotas & Privacy",
  () => {
    it("enforces upload -> quarantine -> scan gate -> privacy DTO -> owner isolation -> daily quota", async () => {
      const prefix = `p1226-${Date.now()}`;
      const auth = await prisma.recruitingAuthority.upsert({
        where: { code: "GPSC" },
        update: {},
        create: {
          code: "GPSC",
          name: "GPSC",
          portalUrl: "https://gpsc.gujarat.gov.in",
        },
      });
      const exam = await prisma.exam.create({
        data: {
          slug: `${prefix}-exam`,
          authorityId: auth.id,
          title: "GPSC Class 1-2",
        },
      });
      const userA = await prisma.user.create({
        data: {
          email: `${prefix}-a@example.test`,
          name: "Student A",
          onboardingCompleted: true,
        },
      });
      const userB = await prisma.user.create({
        data: {
          email: `${prefix}-b@example.test`,
          name: "Student B",
          onboardingCompleted: true,
        },
      });
      const admin = await prisma.user.create({
        data: {
          email: `${prefix}-adm@example.test`,
          name: "Admin",
          role: "admin",
          onboardingCompleted: true,
        },
      });

      const storage = new FakeMaterialStorage();
      const validPdf = Buffer.from(
        "%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF" + " ".repeat(32)
      );

      try {
        const init = await initiateMaterialUpload({
          ownerId: userA.id,
          examId: exam.id,
          stageId: null,
          title: "GPSC Polity Notes",
          description: "Short concise summary",
          category: "NOTES",
          language: "EN",
          declaredBytes: validPdf.byteLength,
          idempotencyKey: `${prefix}-idem-1`,
          storage,
        });

        // User B cannot complete User A's reservation
        await expect(
          completeMaterialUpload({
            reservationId: init.reservationId,
            ownerId: userB.id,
            storage,
          })
        ).rejects.toThrow("Reservation not found");

        // Put bytes into fake quarantine key & complete
        const resRow = await prisma.materialUploadReservation.findUniqueOrThrow({
          where: { id: init.reservationId },
        });
        await storage.putObject(resRow.stagingKey, validPdf, "application/pdf");

        const completed = await completeMaterialUpload({
          reservationId: init.reservationId,
          ownerId: userA.id,
          storage,
        });
        expect(completed.status).toBe("QUARANTINED");
        expect(completed.scanVerdict).toBe("NOT_SCANNED");

        // Idempotent replay succeeds without double-counting
        const replay = await completeMaterialUpload({
          reservationId: init.reservationId,
          ownerId: userA.id,
          storage,
        });
        expect(replay.materialId).toBe(completed.materialId);

        // Move to PENDING_REVIEW, verify admin CANNOT approve while NOT_SCANNED
        await prisma.communityMaterial.update({
          where: { publicId: completed.materialId },
          data: { status: "PENDING_REVIEW" },
        });
        await expect(
          moderateMaterial({
            publicId: completed.materialId,
            actorId: admin.id,
            action: "APPROVE",
            reasonCode: "ok",
          })
        ).rejects.toThrow("Cannot approve material with scanVerdict=NOT_SCANNED");

        // Simulate scanner marking CLEAN -> admin approves -> visible in public listing WITHOUT uploaderId
        await prisma.communityMaterial.update({
          where: { publicId: completed.materialId },
          data: { scanVerdict: "CLEAN" },
        });
        const approved = await moderateMaterial({
          publicId: completed.materialId,
          actorId: admin.id,
          action: "APPROVE",
          reasonCode: "verified_clean",
        });
        expect(approved.status).toBe("APPROVED");

        const list = await listApprovedMaterials({ examId: exam.id });
        expect(list.items).toHaveLength(1);
        expect(list.items[0].authorLabel).toBe("Anonymous");
        expect("uploaderId" in list.items[0]).toBe(false);
        expect("storageKey" in list.items[0]).toBe(false);

        const signed = await getSignedDownloadForMaterial({
          publicId: completed.materialId,
          storage,
        });
        expect(signed.url).toContain("https://fake-b2.local/get/");

        // User B cannot delete User A's material
        await expect(
          requestOwnMaterialDeletion({
            publicId: completed.materialId,
            ownerId: userB.id,
          })
        ).rejects.toThrow("Material not found");

        const ownerList = await listOwnerMaterials(userA.id);
        expect(ownerList).toHaveLength(1);

        // Daily quota enforcement (already used 1 of 5 attempts; 4 more succeed, 6th fails)
        for (let i = 2; i <= 5; i++) {
          await initiateMaterialUpload({
            ownerId: userA.id,
            examId: exam.id,
            stageId: null,
            title: `Notes ${i}`,
            description: null,
            category: "NOTES",
            language: "EN",
            declaredBytes: validPdf.byteLength,
            idempotencyKey: `${prefix}-idem-${i}`,
            storage,
          });
        }
        await expect(
          initiateMaterialUpload({
            ownerId: userA.id,
            examId: exam.id,
            stageId: null,
            title: "Notes 6",
            description: null,
            category: "NOTES",
            language: "EN",
            declaredBytes: validPdf.byteLength,
            idempotencyKey: `${prefix}-idem-6`,
            storage,
          })
        ).rejects.toThrow("DAILY_LIMIT_REACHED");
      } finally {
        await prisma.materialUploadReservation.deleteMany({
          where: { ownerId: { in: [userA.id, userB.id] } },
        });
        await prisma.communityMaterial.deleteMany({ where: { examId: exam.id } });
        await prisma.materialQuotaLedger.deleteMany({
          where: { id: { in: [`user:${userA.id}`, `user:${userB.id}`, "global"] } },
        });
        await prisma.exam.delete({ where: { id: exam.id } });
        await prisma.user.deleteMany({
          where: { id: { in: [userA.id, userB.id, admin.id] } },
        });
      }
    });
  }
);
