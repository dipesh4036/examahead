import { prisma } from "@/lib/db";
import { isDatabaseConfigured, isGeminiConfigured } from "@/lib/env";
import {
  computeSha256,
  extractRecruitmentFromPdfBytes,
} from "@/server/extraction/gemini-extractor";
import { ALL_SOURCE_ADAPTERS } from "@/server/sources/adapters";
import {
  isAllowedOfficialUrl,
  normalizeGujaratiText,
} from "@/server/sources/http-client";
import type { RawDiscoveredItem, SourceCode } from "@/server/sources/types";
import { validateExtractedRecruitment } from "@/server/validation/cross-check";

export interface SyncBatchReport {
  runStartedAt: string;
  skippedOverlap: boolean;
  sourcesAttempted: number;
  sourcesSucceeded: number;
  recordsDiscovered: number;
  recordsStored: number;
  pdfsExtracted: number;
  errors: { source: SourceCode; message: string }[];
}

function toSlug(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 72);
}

export function deduplicateDiscoveredItems(
  items: RawDiscoveredItem[]
): RawDiscoveredItem[] {
  const map = new Map<string, RawDiscoveredItem>();
  for (const item of items) {
    const key = item.adNumber
      ? `${item.authorityCode}::${item.adNumber.toUpperCase()}`
      : `${item.authorityCode}::${toSlug(item.title)}`;
    if (!map.has(key)) {
      map.set(key, {
        ...item,
        title: normalizeGujaratiText(item.title),
      });
    }
  }
  return Array.from(map.values());
}

/**
 * Bounded, idempotent ingestion pipeline:
 * Discover -> Fetch -> Normalize -> Deduplicate -> Extract (Gemini PDF) -> Validate -> Store
 */
export async function runIngestionBatch(options?: {
  sourceCodes?: SourceCode[];
  maxItemsPerSource?: number;
  maxPdfExtractions?: number;
}): Promise<SyncBatchReport> {
  const startedAt = new Date();
  const maxItems = options?.maxItemsPerSource ?? 10;
  const maxPdfs = options?.maxPdfExtractions ?? 2;

  if (!isDatabaseConfigured()) {
    return {
      runStartedAt: startedAt.toISOString(),
      skippedOverlap: false,
      sourcesAttempted: 0,
      sourcesSucceeded: 0,
      recordsDiscovered: 0,
      recordsStored: 0,
      pdfsExtracted: 0,
      errors: [
        {
          source: "OJAS",
          message: "DATABASE_URL is not configured; skipped persistence.",
        },
      ],
    };
  }

  const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000);
  const activeRun = await prisma.scrapeRun.findFirst({
    where: { status: "running", startedAt: { gte: tenMinutesAgo } },
    select: { id: true },
  });

  if (activeRun) {
    return {
      runStartedAt: startedAt.toISOString(),
      skippedOverlap: true,
      sourcesAttempted: 0,
      sourcesSucceeded: 0,
      recordsDiscovered: 0,
      recordsStored: 0,
      pdfsExtracted: 0,
      errors: [],
    };
  }

  const adapters = options?.sourceCodes?.length
    ? ALL_SOURCE_ADAPTERS.filter((a) => options.sourceCodes!.includes(a.code))
    : ALL_SOURCE_ADAPTERS;

  const settled = await Promise.allSettled(
    adapters.map((adapter) => adapter.discover())
  );

  let sourcesSucceeded = 0;
  let recordsDiscovered = 0;
  let recordsStored = 0;
  let pdfsExtracted = 0;
  const errors: { source: SourceCode; message: string }[] = [];

  for (let i = 0; i < adapters.length; i++) {
    const adapter = adapters[i];
    const outcome = settled[i];

    const dataSource = await prisma.dataSource.upsert({
      where: { code: adapter.code },
      create: {
        code: adapter.code,
        name: adapter.name,
        priority: adapter.priority,
        baseUrl: adapter.baseUrl,
      },
      update: { name: adapter.name, baseUrl: adapter.baseUrl },
    });

    const authority = await prisma.recruitingAuthority.upsert({
      where: { code: adapter.code },
      create: {
        code: adapter.code,
        name: adapter.name,
        portalUrl: adapter.baseUrl,
      },
      update: {},
    });

    const runRecord = await prisma.scrapeRun.create({
      data: {
        sourceId: dataSource.id,
        startedAt,
        status: "running",
      },
    });

    if (outcome.status === "rejected" || !outcome.value.ok) {
      const errMsg =
        outcome.status === "rejected"
          ? String(outcome.reason)
          : outcome.value.error ?? "Discovery failed";

      errors.push({ source: adapter.code, message: errMsg });

      await prisma.scrapeRun.update({
        where: { id: runRecord.id },
        data: {
          finishedAt: new Date(),
          status: "failed",
          errorSummary: errMsg.slice(0, 300),
        },
      });

      await prisma.dataSource.update({
        where: { id: dataSource.id },
        data: {
          lastStatus: "failed",
          consecutiveFailures: { increment: 1 },
        },
      });
      continue;
    }

    sourcesSucceeded += 1;
    const deduped = deduplicateDiscoveredItems(outcome.value.items).slice(
      0,
      maxItems
    );
    recordsDiscovered += deduped.length;

    let storedForSource = 0;
    for (const item of deduped) {
      const adNo = item.adNumber ?? `AUTO-${toSlug(item.title).slice(0, 24)}`;
      const slug = toSlug(`${adapter.code}-${adNo}`);

      if (item.kind === "corrigendum" || item.kind === "update") {
        const lowerTitle = item.title.toLowerCase();
        const updateCategory =
          item.kind === "corrigendum"
            ? "corrigendum"
            : lowerTitle.includes("admit") || lowerTitle.includes("call letter")
              ? "admit-cards"
              : lowerTitle.includes("answer key") || lowerTitle.includes("response sheet")
                ? "answer-keys"
                : lowerTitle.includes("result") || lowerTitle.includes("selection list") || lowerTitle.includes("waiting list") || lowerTitle.includes("recommendation")
                  ? "results"
                  : lowerTitle.includes("document") || lowerTitle.includes("counselling") || lowerTitle.includes("scrutiny")
                    ? "document-verification"
                    : "exam-schedule";
        const updateSlug = `${slug}-${updateCategory}-${toSlug(item.title).slice(0, 20)}`;
        await prisma.recruitmentUpdate.upsert({
          where: { slug: updateSlug },
          create: {
            slug: updateSlug,
            authorityId: authority.id,
            category: updateCategory,
            title: item.title,
            shortDescription: `${updateCategory.replace(/-/g, " ")} notice from ${adapter.name}`,
            officialPdfUrl: item.pdfUrl ?? item.listingUrl,
            sourceUrl: item.listingUrl,
            verificationState: "NEEDS_REVIEW",
          },
          update: {
            title: item.title,
            officialPdfUrl: item.pdfUrl ?? item.listingUrl,
            sourceUrl: item.listingUrl,
          },
        });
        storedForSource += 1;
        continue;
      }

      const recruitment = await prisma.recruitment.upsert({
        where: {
          authorityId_adNumber: {
            authorityId: authority.id,
            adNumber: adNo,
          },
        },
        create: {
          slug,
          authorityId: authority.id,
          adNumber: adNo,
          title: item.title,
          department: adapter.name,
          sourceUrl: item.pdfUrl ?? item.listingUrl,
          verificationState: "PENDING",
          lastSyncedAt: new Date(),
        },
        update: {
          lastSyncedAt: new Date(),
        },
      });

      // Bounded Gemini PDF extraction + cross-check validation (with SSRF guard)
      if (
        item.pdfUrl &&
        isAllowedOfficialUrl(item.pdfUrl) &&
        isGeminiConfigured() &&
        pdfsExtracted < maxPdfs
      ) {
        try {
          const pdfRes = await fetch(item.pdfUrl, {
            signal: AbortSignal.timeout(10000),
          });
          if (pdfRes.ok) {
            const buf = Buffer.from(await pdfRes.arrayBuffer());
            if (buf.length > 0 && buf.length <= 4 * 1024 * 1024) {
              const sha256 = computeSha256(buf);
              const sourceDoc = await prisma.sourceDocument.upsert({
                where: { sha256 },
                create: {
                  sourceId: dataSource.id,
                  url: item.pdfUrl,
                  sha256,
                },
                update: {},
              });
              const extraction = await extractRecruitmentFromPdfBytes(
                buf,
                sourceDoc.id
              );
              if (extraction.data) {
                pdfsExtracted += 1;
                const validation = validateExtractedRecruitment(
                  extraction.data,
                  null
                );

                await prisma.recruitment.update({
                  where: { id: recruitment.id },
                  data: {
                    verificationState: validation.verificationState,
                    pdfPageEvidence: extraction.data.pdfPageEvidence,
                  },
                });

                if (extraction.data.vacanciesTotal !== null) {
                  await prisma.vacancy.upsert({
                    where: { recruitmentId: recruitment.id },
                    create: {
                      recruitmentId: recruitment.id,
                      total: extraction.data.vacanciesTotal,
                    },
                    update: { total: extraction.data.vacanciesTotal },
                  });
                }

                if (extraction.data.salaryDisplay) {
                  await prisma.salary.upsert({
                    where: { recruitmentId: recruitment.id },
                    create: {
                      recruitmentId: recruitment.id,
                      displayLabel: extraction.data.salaryDisplay,
                    },
                    update: { displayLabel: extraction.data.salaryDisplay },
                  });
                }

                if (extraction.data.qualificationSummary) {
                  await prisma.eligibilityRule.upsert({
                    where: { recruitmentId: recruitment.id },
                    create: {
                      recruitmentId: recruitment.id,
                      educationSummary: extraction.data.qualificationSummary,
                      minAge: extraction.data.minAge,
                      maxAgeGeneral: extraction.data.maxAgeGeneral,
                      cutoffDateIso: extraction.data.applicationDeadlineIso,
                    },
                    update: {
                      educationSummary: extraction.data.qualificationSummary,
                      minAge: extraction.data.minAge,
                      maxAgeGeneral: extraction.data.maxAgeGeneral,
                    },
                  });
                }

                for (const issue of validation.issues) {
                  await prisma.verificationIssue.create({
                    data: {
                      recruitmentId: recruitment.id,
                      field: issue.field,
                      severity: issue.severity,
                      message: issue.message,
                    },
                  });
                }
              }
            }
          }
        } catch {
          // Non-fatal PDF extraction error; recruitment record remains stored as PENDING
        }
      }

      storedForSource += 1;
    }

    recordsStored += storedForSource;

    await prisma.scrapeRun.update({
      where: { id: runRecord.id },
      data: {
        finishedAt: new Date(),
        status: "completed",
        recordsDiscovered: deduped.length,
        recordsPublished: storedForSource,
      },
    });

    await prisma.dataSource.update({
      where: { id: dataSource.id },
      data: {
        lastSuccessAt: new Date(),
        lastStatus: "healthy",
        consecutiveFailures: 0,
      },
    });
  }

  return {
    runStartedAt: startedAt.toISOString(),
    skippedOverlap: false,
    sourcesAttempted: adapters.length,
    sourcesSucceeded,
    recordsDiscovered,
    recordsStored,
    pdfsExtracted,
    errors,
  };
}
