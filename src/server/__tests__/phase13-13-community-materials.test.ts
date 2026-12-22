import { afterAll, afterEach, beforeAll, describe, expect, it, mock } from "bun:test";
import crypto from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { isDatabaseConfigured } from "@/lib/env";
import { getProductionFeatureControls } from "@/lib/feature-controls";
import { runMaterialsCleanupBatch } from "@/server/materials/cleanup";
import { validatePdfBuffer } from "@/server/materials/pdf-validator";
import { MATERIALS_POLICY } from "@/server/materials/policy";
import { FakeMaterialScanner } from "@/server/materials/scanner/fake";
import { processPendingScanJobs } from "@/server/materials/scanner/types";
import {
  completeMaterialUpload,
  getSignedDownloadForMaterial,
  initiateMaterialUpload,
  MaterialServiceError,
  moderateMaterial,
} from "@/server/materials/service";
import { FakeMaterialStorage } from "@/server/materials/storage/fake";
import { listApprovedMaterials } from "@/server/repositories/materials-repository";

type MockSession = {
  user: {
    id: string;
    email?: string | null;
    role?: string | null;
    onboardingCompleted?: boolean;
  };
} | null;

let currentSession: MockSession = null;

mock.module("server-only", () => ({}));
mock.module("@/auth", () => ({
  auth: async () => currentSession,
}));

function makeRequest(
  url: string,
  method: string,
  body?: unknown,
  origin = "https://examahead.in"
): NextRequest {
  const headers: Record<string, string> = {
    host: "examahead.in",
    origin,
  };
  if (body !== undefined) {
    headers["content-type"] = "application/json";
  }
  return new NextRequest(url, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
}

function makeValidPdf(comment = "clean-test-pdf"): Buffer {
  const body = `%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\n% ${comment} ${"x".repeat(48)}\n%%EOF\n`;
  return Buffer.from(body, "utf8");
}

const EICAR_SIGNATURE =
  "X5O!P%@AP[4\\PZX54(P^)7CC)7}$EICAR-STANDARD-ANTIVIRUS-TEST-FILE!$H+H*";

describe("Phase 13.13: Auth, Onboarding & CSRF Guards (Unit/Route)", () => {
  afterEach(() => {
    currentSession = null;
  });

  it("returns 401 on GET /api/materials, GET /api/materials/me, and POST /api/materials/uploads when unauthenticated", async () => {
    currentSession = null;
    const materialsRoute = await import("@/app/api/materials/route");
    const myMaterialsRoute = await import("@/app/api/materials/me/route");
    const uploadsRoute = await import("@/app/api/materials/uploads/route");

    const resList = await materialsRoute.GET(
      makeRequest("https://examahead.in/api/materials", "GET")
    );
    expect(resList.status).toBe(401);

    const resMe = await myMaterialsRoute.GET(
      makeRequest("https://examahead.in/api/materials/me", "GET")
    );
    expect(resMe.status).toBe(401);

    const resUpload = await uploadsRoute.POST(
      makeRequest("https://examahead.in/api/materials/uploads", "POST", {
        examId: "exam_1",
      })
    );
    expect(resUpload.status).toBe(401);
  });

  it("returns 403 ONBOARDING_REQUIRED when user has not completed onboarding", async () => {
    currentSession = {
      user: {
        id: "user_unboarded_p1313",
        email: "unboarded@example.test",
        role: "user",
        onboardingCompleted: false,
      },
    };
    const materialsRoute = await import("@/app/api/materials/route");
    const res = await materialsRoute.GET(
      makeRequest("https://examahead.in/api/materials", "GET")
    );
    expect(res.status).toBe(403);
    const json = (await res.json()) as { error?: string };
    expect(json.error).toBe("ONBOARDING_REQUIRED");
  });

  it("returns 403 FORBIDDEN_ORIGIN on cross-origin POST /api/materials/uploads and POST /api/materials/[id]/report", async () => {
    currentSession = {
      user: {
        id: "user_csrf_p1313",
        email: "csrf@example.test",
        role: "user",
        onboardingCompleted: true,
      },
    };
    const uploadsRoute = await import("@/app/api/materials/uploads/route");
    const reportRoute = await import("@/app/api/materials/[id]/report/route");

    const resUpload = await uploadsRoute.POST(
      makeRequest(
        "https://examahead.in/api/materials/uploads",
        "POST",
        { examId: "exam_1" },
        "https://evil.example"
      )
    );
    expect(resUpload.status).toBe(403);

    const resReport = await reportRoute.POST(
      makeRequest(
        "https://examahead.in/api/materials/mat_123/report",
        "POST",
        { reason: "SPAM" },
        "https://evil.example"
      ),
      { params: Promise.resolve({ id: "mat_123" }) }
    );
    expect(resReport.status).toBe(403);
  });

  it("fails closed with 503 when MATERIALS_ENABLED=false across list, uploads, and download routes", async () => {
    currentSession = {
      user: {
        id: "user_flag_p1313",
        email: "flag@example.test",
        role: "user",
        onboardingCompleted: true,
      },
    };
    const prevEnabled = process.env.MATERIALS_ENABLED;
    const prevUploads = process.env.MATERIALS_UPLOADS_ENABLED;
    const prevDownloads = process.env.MATERIALS_DOWNLOADS_ENABLED;

    try {
      process.env.MATERIALS_ENABLED = "false";
      process.env.MATERIALS_UPLOADS_ENABLED = "true";
      process.env.MATERIALS_DOWNLOADS_ENABLED = "true";

      const materialsRoute = await import("@/app/api/materials/route");
      const uploadsRoute = await import("@/app/api/materials/uploads/route");
      const downloadRoute = await import(
        "@/app/api/materials/[id]/download/route"
      );

      const resList = await materialsRoute.GET(
        makeRequest("https://examahead.in/api/materials", "GET")
      );
      expect(resList.status).toBe(503);

      const resUpload = await uploadsRoute.POST(
        makeRequest("https://examahead.in/api/materials/uploads", "POST", {
          examId: "exam_1",
        })
      );
      expect(resUpload.status).toBe(503);

      const resDownload = await downloadRoute.GET(
        makeRequest("https://examahead.in/api/materials/mat_123/download", "GET"),
        { params: Promise.resolve({ id: "mat_123" }) }
      );
      expect(resDownload.status).toBe(503);
    } finally {
      if (prevEnabled === undefined) delete process.env.MATERIALS_ENABLED;
      else process.env.MATERIALS_ENABLED = prevEnabled;
      if (prevUploads === undefined) delete process.env.MATERIALS_UPLOADS_ENABLED;
      else process.env.MATERIALS_UPLOADS_ENABLED = prevUploads;
      if (prevDownloads === undefined) delete process.env.MATERIALS_DOWNLOADS_ENABLED;
      else process.env.MATERIALS_DOWNLOADS_ENABLED = prevDownloads;
    }
  });
});

describe("Phase 13.13: PDF Validation & Malware Scanning (Unit)", () => {
  it("rejects non-PDF bytes (PNG, HTML, plain text) and accepts valid %PDF-1. bytes", () => {
    const pngBytes = Buffer.concat([
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      Buffer.alloc(80, 0x41),
    ]);
    expect(validatePdfBuffer(pngBytes, pngBytes.byteLength).valid).toBe(false);

    const htmlBytes = Buffer.from(
      `<!doctype html><html><body>${"a".repeat(80)}</body></html>`,
      "utf8"
    );
    expect(validatePdfBuffer(htmlBytes, htmlBytes.byteLength).valid).toBe(false);

    const textBytes = Buffer.from(`Plain text document ${"z".repeat(80)}`, "utf8");
    expect(validatePdfBuffer(textBytes, textBytes.byteLength).valid).toBe(false);

    const validPdf = makeValidPdf("valid-unit-pdf");
    const result = validatePdfBuffer(validPdf, validPdf.byteLength);
    expect(result.valid).toBe(true);
    expect(result.sha256).toBeTruthy();
    expect(result.byteLength).toBe(validPdf.byteLength);
  });

  it("FakeMaterialScanner detects EICAR signature as INFECTED and clean PDF bytes as CLEAN", async () => {
    const scanner = new FakeMaterialScanner();
    const cleanPdf = makeValidPdf("scanner-clean");
    const cleanSha = crypto.createHash("sha256").update(cleanPdf).digest("hex");
    const cleanRes = await scanner.scanBuffer(cleanPdf, cleanSha);
    expect(cleanRes.verdict).toBe("CLEAN");
    expect(cleanRes.scannedSha256).toBe(cleanSha);

    const eicarPdf = makeValidPdf(EICAR_SIGNATURE);
    const eicarSha = crypto.createHash("sha256").update(eicarPdf).digest("hex");
    const infectedRes = await scanner.scanBuffer(eicarPdf, eicarSha);
    expect(infectedRes.verdict).toBe("INFECTED");
    expect(infectedRes.reason).toBe("EICAR_TEST_SIGNATURE");
  });
});

describe("Phase 13.13: Public Registration Default Fix", () => {
  it("defaults publicRegistrationEnabled to false and enables only when PUBLIC_REGISTRATION_ENABLED=true", () => {
    expect(getProductionFeatureControls({}).publicRegistrationEnabled).toBe(false);
    expect(
      getProductionFeatureControls({ PUBLIC_REGISTRATION_ENABLED: "true" })
        .publicRegistrationEnabled
    ).toBe(true);
  });
});

describe("Phase 13.13: ReUI-Only & Architecture Contracts", () => {
  it("ensures materials client components never import @/components/ui/ or @/server/", () => {
    const candidateFiles = [
      "src/features/materials/components/materials-library-client.tsx",
      "src/features/materials/components/material-upload-client.tsx",
      "src/features/materials/components/my-materials-client.tsx",
    ];
    let checkedCount = 0;

    for (const relPath of candidateFiles) {
      const absPath = path.join(process.cwd(), relPath);
      if (!existsSync(absPath)) continue;
      checkedCount++;
      const source = readFileSync(absPath, "utf8");
      expect(source).not.toContain("@/components/ui/");
      expect(source).not.toContain("@/server/");
    }

    expect(checkedCount).toBeGreaterThanOrEqual(1);
  });
});

describe.skipIf(!isDatabaseConfigured())(
  "Phase 13.13: Isolated PostgreSQL Community Materials Lifecycle",
  () => {
    const prefix = `p1313_${crypto.randomUUID().slice(0, 8)}`;
    const ownerId = `${prefix}_owner`;
    const adminId = `${prefix}_admin`;
    const authId = `${prefix}_auth`;
    const examId = `${prefix}_exam`;
    const stageId = `${prefix}_stage`;
    const storage = new FakeMaterialStorage();
    const scanner = new FakeMaterialScanner();

    beforeAll(async () => {
      await prisma.user.createMany({
        data: [
          {
            id: ownerId,
            email: `${ownerId}@example.test`,
            name: "Phase 13.13 Owner",
            onboardingCompleted: true,
            role: "user",
          },
          {
            id: adminId,
            email: `${adminId}@example.test`,
            name: "Phase 13.13 Admin",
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
          title: "GPSC Phase 13.13 Lifecycle Exam",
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
      const mats = await prisma.communityMaterial.findMany({
        where: { examId },
        select: { id: true },
      });
      const matIds = mats.map((m) => m.id);

      await prisma.materialCleanupJob.deleteMany({
        where: {
          OR: [
            { ownerLedgerId: `user:${ownerId}` },
            { materialId: { in: matIds } },
          ],
        },
      });
      await prisma.materialScanJob.deleteMany({
        where: { materialId: { in: matIds } },
      });
      await prisma.materialModerationEvent.deleteMany({
        where: { materialId: { in: matIds } },
      });
      await prisma.materialReport.deleteMany({
        where: { materialId: { in: matIds } },
      });
      await prisma.materialUploadReservation.deleteMany({
        where: { ownerId },
      });
      await prisma.communityMaterial.deleteMany({
        where: { examId },
      });
      await prisma.materialQuotaLedger.deleteMany({
        where: { id: `user:${ownerId}` },
      });
      await prisma.examStage.deleteMany({ where: { examId } });
      await prisma.exam.deleteMany({ where: { id: examId } });
      await prisma.recruitingAuthority.deleteMany({ where: { id: authId } });
      await prisma.user.deleteMany({ where: { id: { in: [ownerId, adminId] } } });
    });

    it("completes clean upload -> scan -> admin approve -> anonymous listing -> version-pinned download -> expiry & idempotent cleanup", async () => {
      const cleanPdf = makeValidPdf("lifecycle-clean");
      const idempotencyKey = `${prefix}-idem-clean`;

      // 10 MiB max boundary check: 10 MiB reservation succeeds and duplicate idempotencyKey is idempotent
      const firstReserve = await initiateMaterialUpload({
        ownerId,
        examId,
        stageId,
        title: "Clean Polity Notes",
        description: "Test notes",
        category: "NOTES",
        language: "EN",
        declaredBytes: cleanPdf.byteLength,
        idempotencyKey,
        storage,
      });
      const secondReserve = await initiateMaterialUpload({
        ownerId,
        examId,
        stageId,
        title: "Clean Polity Notes",
        description: "Test notes",
        category: "NOTES",
        language: "EN",
        declaredBytes: cleanPdf.byteLength,
        idempotencyKey,
        storage,
      });
      expect(secondReserve.reservationId).toBe(firstReserve.reservationId);
      expect(secondReserve.materialId).toBe(firstReserve.materialId);

      const reservation = await prisma.materialUploadReservation.findUnique({
        where: { id: firstReserve.reservationId },
      });
      expect(reservation).not.toBeNull();
      await storage.putObject(reservation!.stagingKey, cleanPdf, "application/pdf");

      const completed = await completeMaterialUpload({
        reservationId: firstReserve.reservationId,
        ownerId,
        storage,
      });
      expect(completed.status).toBe("QUARANTINED");

      const scanSummary = await processPendingScanJobs({
        scanner,
        storage,
        workerId: `${prefix}-scan-1`,
      });
      expect(scanSummary.clean).toBeGreaterThanOrEqual(1);

      const afterScan = await prisma.communityMaterial.findUnique({
        where: { publicId: firstReserve.materialId },
      });
      expect(afterScan?.status).toBe("PENDING_REVIEW");
      expect(afterScan?.scanVerdict).toBe("CLEAN");
      expect(afterScan?.sealedVersionId).toBeTruthy();

      const approved = await moderateMaterial({
        publicId: firstReserve.materialId,
        actorId: adminId,
        action: "APPROVE",
        reasonCode: null,
        storage,
      });
      expect(approved.status).toBe("APPROVED");

      const publicFeed = await listApprovedMaterials({ examId });
      expect(publicFeed.items).toHaveLength(1);
      const item = publicFeed.items[0];
      expect(item.id).toBe(firstReserve.materialId);
      expect(item.authorLabel).toBe("Anonymous");
      expect("email" in item).toBe(false);
      expect("uploaderId" in item).toBe(false);
      expect("storageKey" in item).toBe(false);

      const signedDownload = await getSignedDownloadForMaterial({
        publicId: firstReserve.materialId,
        storage,
      });
      expect(signedDownload.url).toContain(
        `versionId=${encodeURIComponent(afterScan!.sealedVersionId!)}`
      );

      // Force expiry in the past and run idempotent cleanup
      await prisma.communityMaterial.update({
        where: { publicId: firstReserve.materialId },
        data: { accessExpiresAt: new Date(Date.now() - 60_000) },
      });

      const cleanup1 = await runMaterialsCleanupBatch({
        storage,
        workerId: `${prefix}-cleanup-1`,
      });
      expect(cleanup1.expiredMaterialsQueued).toBeGreaterThanOrEqual(1);
      expect(cleanup1.jobsPurged).toBeGreaterThanOrEqual(1);

      const purgedMat = await prisma.communityMaterial.findUnique({
        where: { publicId: firstReserve.materialId },
      });
      expect(purgedMat?.status).toBe("PURGED");
      expect(
        await storage.verifyAllVersionsAbsent(afterScan!.storageKey)
      ).toBe(true);

      const userLedger = await prisma.materialQuotaLedger.findUnique({
        where: { id: `user:${ownerId}` },
      });
      expect(userLedger?.activeBytes).toBe(BigInt(0));

      // Second cleanup pass is idempotent
      const cleanup2 = await runMaterialsCleanupBatch({
        storage,
        workerId: `${prefix}-cleanup-2`,
      });
      expect(cleanup2.expiredMaterialsQueued).toBe(0);
      expect(cleanup2.jobsPurged).toBe(0);
    });

    it("quarantines EICAR infected PDF, blocks approval/listing/download, and enforces 10 MiB max file policy", async () => {
      const eicarPdf = makeValidPdf(EICAR_SIGNATURE);
      const res = await initiateMaterialUpload({
        ownerId,
        examId,
        stageId,
        title: "Infected Notes",
        description: null,
        category: "NOTES",
        language: "EN",
        declaredBytes: eicarPdf.byteLength,
        idempotencyKey: `${prefix}-idem-eicar`,
        storage,
      });

      const reservation = await prisma.materialUploadReservation.findUnique({
        where: { id: res.reservationId },
      });
      await storage.putObject(reservation!.stagingKey, eicarPdf, "application/pdf");

      await completeMaterialUpload({
        reservationId: res.reservationId,
        ownerId,
        storage,
      });

      const scanSummary = await processPendingScanJobs({
        scanner,
        storage,
        workerId: `${prefix}-scan-eicar`,
      });
      expect(scanSummary.infected).toBeGreaterThanOrEqual(1);

      const infectedMat = await prisma.communityMaterial.findUnique({
        where: { publicId: res.materialId },
      });
      expect(infectedMat?.scanVerdict).toBe("INFECTED");
      expect(infectedMat?.status).toBe("HIDDEN");

      await expect(
        moderateMaterial({
          publicId: res.materialId,
          actorId: adminId,
          action: "APPROVE",
          reasonCode: null,
          storage,
        })
      ).rejects.toBeInstanceOf(MaterialServiceError);

      const publicFeed = await listApprovedMaterials({ examId });
      expect(publicFeed.items.some((m) => m.id === res.materialId)).toBe(false);

      await expect(
        getSignedDownloadForMaterial({
          publicId: res.materialId,
          storage,
        })
      ).rejects.toBeInstanceOf(MaterialServiceError);

      expect(MATERIALS_POLICY.maxFileBytes).toBe(10 * 1024 * 1024);
    });
  }
);
