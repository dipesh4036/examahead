import { afterEach, describe, expect, it, mock } from "bun:test";
import { readFileSync } from "node:fs";
import path from "node:path";
import { prisma } from "@/lib/db";
import { isDatabaseConfigured } from "@/lib/env";
import { getProductionFeatureControls } from "@/lib/feature-controls";
import { isSourceRestrictedFromPublicApi } from "@/server/compliance/source-registry";
import { queueNotificationEvent } from "@/server/notifications/web-push";

mock.module("server-only", () => ({}));

const {
  getFrontendExamHubBySlug,
  getFrontendSyllabusBySlug,
  isEmergencyUnpublished,
  listFrontendExamHubsPaginated,
  listFrontendQuestionPapersPaginated,
  listFrontendSyllabiPaginated,
} = await import("@/server/repositories/recruitment-repository");

function readRepoFile(relPath: string): string {
  return readFileSync(path.join(process.cwd(), relPath), "utf8");
}

function extractFunctionSlice(source: string, fnName: string, nextMarker?: string): string {
  const start = source.indexOf(`export async function ${fnName}`);
  expect(start).toBeGreaterThan(-1);
  if (!nextMarker) return source.slice(start);
  const end = source.indexOf(nextMarker, start + 1);
  return end > start ? source.slice(start, end) : source.slice(start);
}

describe("Phase 13.9: Compliance Enforcement in recruitment-repository.ts", () => {
  it("enforces isSourceRestrictedFromPublicApi and isEmergencyUnpublished helpers accurately", () => {
    expect(isSourceRestrictedFromPublicApi("GPSC", {})).toBe(true);
    expect(isSourceRestrictedFromPublicApi("GPSC_OJAS", {})).toBe(true);
    expect(isSourceRestrictedFromPublicApi("GSSSB", {})).toBe(true);
    expect(isSourceRestrictedFromPublicApi("GPSSB", {})).toBe(true);
    expect(isSourceRestrictedFromPublicApi("UNKNOWN_BOARD", {})).toBe(true);
    expect(
      isSourceRestrictedFromPublicApi("GPSC", {
        RESTRICTED_SOURCE_PUBLICATION_ENABLED: "true",
      })
    ).toBe(false);

    expect(isEmergencyUnpublished(null)).toBe(false);
    expect(isEmergencyUnpublished(undefined)).toBe(false);
    expect(isEmergencyUnpublished([])).toBe(false);
    expect(isEmergencyUnpublished({ _unpublish: { unpublished: false } })).toBe(false);
    expect(
      isEmergencyUnpublished({
        _unpublish: { unpublished: true, reason: "Compliance takedown" },
      })
    ).toBe(true);
  });

  it("wires compliance guards across all 5 frontend preparation hub functions in recruitment-repository.ts", () => {
    const repoSource = readRepoFile("src/server/repositories/recruitment-repository.ts");

    const listHubsSlice = extractFunctionSlice(
      repoSource,
      "listFrontendExamHubsPaginated",
      "export async function listFrontendExamHubs"
    );
    expect(listHubsSlice).toContain("isSourceRestrictedFromPublicApi");
    expect(listHubsSlice).toContain("isEmergencyUnpublished");

    const getHubSlice = extractFunctionSlice(
      repoSource,
      "getFrontendExamHubBySlug",
      "function mapDbSyllabusToFrontend"
    );
    expect(getHubSlice).toContain("isSourceRestrictedFromPublicApi");
    expect(getHubSlice).toContain("isEmergencyUnpublished");

    const listSyllabiSlice = extractFunctionSlice(
      repoSource,
      "listFrontendSyllabiPaginated",
      "export async function listFrontendSyllabi"
    );
    expect(listSyllabiSlice).toContain("isSourceRestrictedFromPublicApi");

    const getSyllabusSlice = extractFunctionSlice(
      repoSource,
      "getFrontendSyllabusBySlug",
      "export interface PaginatedPapersResult"
    );
    expect(getSyllabusSlice).toContain("isSourceRestrictedFromPublicApi");

    const listPapersSlice = extractFunctionSlice(
      repoSource,
      "listFrontendQuestionPapersPaginated",
      "export async function listFrontendQuestionPapers"
    );
    expect(listPapersSlice).toContain("isSourceRestrictedFromPublicApi");
  });

  it("fails safe with empty/null results when DATABASE_URL is unset", async () => {
    const originalDbUrl = process.env.DATABASE_URL;
    delete process.env.DATABASE_URL;
    try {
      expect(await listFrontendExamHubsPaginated()).toEqual({
        items: [],
        total: 0,
        page: 1,
        pageSize: 12,
        totalPages: 1,
      });
      expect(await getFrontendExamHubBySlug("any-slug")).toBeNull();
      expect(await listFrontendSyllabiPaginated()).toEqual({
        items: [],
        total: 0,
        page: 1,
        pageSize: 12,
        totalPages: 1,
      });
      expect(await getFrontendSyllabusBySlug("any-slug")).toBeNull();
      expect(await listFrontendQuestionPapersPaginated()).toEqual({
        items: [],
        total: 0,
        page: 1,
        pageSize: 12,
        totalPages: 1,
        availableYears: [],
      });
    } finally {
      if (originalDbUrl !== undefined) {
        process.env.DATABASE_URL = originalDbUrl;
      }
    }
  });
});

describe.skipIf(!isDatabaseConfigured())(
  "Phase 13.9: Live DB Compliance Verification for Preparation Hub Queries",
  () => {
    it("excludes restricted-source (GPSC) records from public exam hubs, syllabi, and question papers", async () => {
      const [hubs, syllabi, papers] = await Promise.all([
        listFrontendExamHubsPaginated({}, 50),
        listFrontendSyllabiPaginated({}, 50),
        listFrontendQuestionPapersPaginated({}, 100),
      ]);

      for (const hub of hubs.items) {
        expect(isSourceRestrictedFromPublicApi(hub.authorityShort, {})).toBe(false);
      }
      for (const syllabus of syllabi.items) {
        expect(isSourceRestrictedFromPublicApi(syllabus.authorityShort, {})).toBe(false);
      }
      for (const paper of papers.items) {
        expect(isSourceRestrictedFromPublicApi(paper.authorityShort, {})).toBe(false);
      }
    });
  }
);

describe("Phase 13.9: Fail-Closed Feature Controls (Ingestion & Community Uploads)", () => {
  it("keeps restricted ingestion, AI/PDF/OCR processing, and community uploads fail-closed in getProductionFeatureControls({})", () => {
    const controls = getProductionFeatureControls({});
    expect(controls.sourceIngestionEnabled).toBe(false);
    expect(controls.restrictedSourcePublicationEnabled).toBe(false);
    expect(controls.pdfDownloadEnabled).toBe(false);
    expect(controls.ocrProcessingEnabled).toBe(false);
    expect(controls.geminiProcessingEnabled).toBe(false);
    expect(controls.communityUploadsEnabled).toBe(false);
    expect(controls.communityDownloadsEnabled).toBe(false);
    expect(controls.webPushEnabled).toBe(false);
  });

  it("enforces chained fail-closed dependencies even when sub-flags are enabled", () => {
    expect(
      getProductionFeatureControls({
        PDF_DOWNLOAD_ENABLED: "true",
        OCR_PROCESSING_ENABLED: "true",
        GEMINI_PROCESSING_ENABLED: "true",
      })
    ).toMatchObject({
      sourceIngestionEnabled: false,
      pdfDownloadEnabled: false,
      ocrProcessingEnabled: false,
      geminiProcessingEnabled: false,
    });

    expect(
      getProductionFeatureControls({
        MATERIALS_UPLOADS_ENABLED: "true",
        MATERIALS_DOWNLOADS_ENABLED: "true",
      })
    ).toMatchObject({
      communityUploadsEnabled: false,
      communityDownloadsEnabled: false,
    });

    expect(
      getProductionFeatureControls({
        MATERIALS_ENABLED: "true",
        MATERIALS_UPLOADS_ENABLED: "true",
      })
    ).toMatchObject({
      communityUploadsEnabled: true,
      communityDownloadsEnabled: false,
    });
  });
});

describe("Phase 13.9: Push Notification Producer (queueNotificationEvent)", () => {
  const createdKeys: string[] = [];

  afterEach(async () => {
    if (isDatabaseConfigured() && createdKeys.length > 0) {
      await prisma.notificationDispatchQueue.deleteMany({
        where: { dedupKey: { in: createdKeys.splice(0) } },
      });
    }
  });

  it("suppresses restricted-source and emergency-unpublished events without hitting the queue", async () => {
    const restricted = await queueNotificationEvent({
      dedupKey: `gpsc-restricted-${Date.now()}`,
      category: "new_recruitment",
      authorityCode: "GPSC",
      title: "GPSC Notice",
      body: "Should be suppressed",
      targetUrl: "/updates",
    });
    if (isDatabaseConfigured()) {
      expect(restricted).toEqual({ queued: false, suppressed: true });
    } else {
      expect(restricted.queued).toBe(false);
    }

    const unpublished = await queueNotificationEvent({
      dedupKey: `gsssb-unpublished-${Date.now()}`,
      category: "date_change",
      authorityCode: "GSSSB",
      title: "Unpublished Notice",
      body: "Should be suppressed",
      targetUrl: "/updates",
      isUnpublished: true,
    });
    if (isDatabaseConfigured()) {
      expect(unpublished).toEqual({ queued: false, suppressed: true });
    } else {
      expect(unpublished.queued).toBe(false);
    }
  });

  it.skipIf(!isDatabaseConfigured())(
    "prevents duplicate events on P2002 and sanitizes external/protocol-relative targetUrl",
    async () => {
      const prevFlag = process.env.RESTRICTED_SOURCE_PUBLICATION_ENABLED;
      process.env.RESTRICTED_SOURCE_PUBLICATION_ENABLED = "true";
      try {
        const dedupKey = `gsssb-dedup-${Date.now()}`;
        createdKeys.push(dedupKey);

        const first = await queueNotificationEvent({
          dedupKey,
          category: "new_recruitment",
          authorityCode: "GSSSB",
          title: "GSSSB Clerk 2026",
          body: "Official notification released",
          targetUrl: "https://evil.example.com/phish",
        });
        expect(first).toEqual({ queued: true });

        const stored = await prisma.notificationDispatchQueue.findUnique({
          where: { dedupKey },
          select: { targetUrl: true },
        });
        expect(stored?.targetUrl).toBe("/updates");

        const duplicate = await queueNotificationEvent({
          dedupKey,
          category: "new_recruitment",
          authorityCode: "GSSSB",
          title: "GSSSB Clerk 2026",
          body: "Official notification released",
          targetUrl: "//evil.example.com/phish",
        });
        expect(duplicate).toEqual({ queued: false, duplicate: true });
      } finally {
        if (prevFlag === undefined) {
          delete process.env.RESTRICTED_SOURCE_PUBLICATION_ENABLED;
        } else {
          process.env.RESTRICTED_SOURCE_PUBLICATION_ENABLED = prevFlag;
        }
      }
    }
  );
});

describe("Phase 13.9: No Fabricated Defaults or Legacy Imports in /exams, /preparation/syllabus, /preparation/papers", () => {
  const targetFiles = [
    "src/app/(public)/exams/page.tsx",
    "src/app/(public)/exams/[slug]/page.tsx",
    "src/app/(public)/preparation/syllabus/page.tsx",
    "src/app/(public)/preparation/papers/page.tsx",
    "src/features/preparation/query.ts",
    "src/features/preparation/types.ts",
  ];

  it("contains zero legacy data imports or fabricated mock defaults", () => {
    const forbiddenPatterns = [
      "@/data/",
      "src/data/",
      "mock-data",
      "Mock index",
      "MOCK_",
      "FAKE_",
      "DUMMY_",
      "placeholderData",
      "exam-calendar-view",
      "dashboard-view",
    ];

    for (const relPath of targetFiles) {
      const content = readRepoFile(relPath);
      for (const pattern of forbiddenPatterns) {
        expect(content).not.toContain(pattern);
      }
    }
  });

  it("uses Next.js 16 async params + Suspense in /exams/[slug] and nullable cutoff/weight contracts", () => {
    const examSlugPage = readRepoFile("src/app/(public)/exams/[slug]/page.tsx");
    expect(examSlugPage).toContain("Suspense");
    expect(examSlugPage).toContain("await params");

    const prepTypes = readRepoFile("src/features/preparation/types.ts");
    expect(prepTypes).toContain("marksWeight: number | null;");
    expect(prepTypes).toContain("generalMarks: number | null;");
    expect(prepTypes).toContain("Preserves null when verified official cut-off marks are unavailable");
  });
});
