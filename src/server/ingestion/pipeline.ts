import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { isDatabaseConfigured, isGeminiConfigured } from "@/lib/env";
import { getProductionFeatureControls } from "@/lib/feature-controls";
import { LeaseConflictError } from "@/lib/errors";
import { logEvent } from "@/lib/logger";
import {
  isAutomatedIngestionAllowed,
  isGeminiProcessingAllowedForSource,
  isPdfProcessingAllowed,
} from "@/server/compliance/source-registry";
import {
  computeSha256,
  extractRecruitmentFromPdfBytes,
} from "@/server/extraction/gemini-extractor";
import { ALL_SOURCE_ADAPTERS } from "@/server/sources/adapters";
import {
  downloadOfficialPdfSafely,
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
  recordsQueued?: number;
  pdfsExtracted: number;
  errors: { source: SourceCode; message: string }[];
}

function toSlug(input: string): string {
  const ascii = input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
  if (ascii.length >= 4) return ascii;
  return `rec-${computeSha256(input).slice(0, 10)}`;
}

/**
 * Normalizes advertisement numbers across OJAS, GPSC, GPSC_OJAS, GSSSB, GPSSB.
 * Examples:
 * - "GPSC/202627/66" -> "66/2026-27"
 * - "GSSSB/202627/469" -> "469/2026-27"
 * - "469/202627" -> "469/2026-27"
 * - "03/2026-27" -> "3/2026-27"
 */
export function normalizeAdNumber(
  raw: string | null | undefined,
): string | null {
  if (!raw) return null;
  const cleaned = normalizeGujaratiText(raw).trim().toUpperCase();
  if (!cleaned) return null;

  // Match PREFIX/YYYYYY/NUM (e.g. GPSC/202627/66 or GSSSB/202627/469)
  const ojasMatch = cleaned.match(
    /^(?:GPSC|GSSSB|GPSSB|GPRB)\/(\d{4})(\d{2})\/0*(\d{1,5})$/,
  );
  if (ojasMatch) {
    return `${ojasMatch[3]}/${ojasMatch[1]}-${ojasMatch[2]}`;
  }

  // Match PREFIX/YYYY-YY/NUM (e.g. GPSC/2026-27/18 -> 18/2026-27)
  const prefixDashMatch = cleaned.match(
    /^(?:GPSC|GSSSB|GPSSB|GPRB|OJAS|GPSC_OJAS)\/(\d{4}-\d{2})\/0*(\d{1,5})$/,
  );
  if (prefixDashMatch) {
    return `${prefixDashMatch[2]}/${prefixDashMatch[1]}`;
  }

  // Match NUM/YYYYYY (e.g. 468/202627)
  const compactMatch = cleaned.match(/^0*(\d{1,5})\/(\d{4})(\d{2})$/);
  if (compactMatch) {
    return `${compactMatch[1]}/${compactMatch[2]}-${compactMatch[3]}`;
  }

  // Match NUM/YYYY-YY (e.g. 03/2026-27 -> 3/2026-27)
  const dashMatch = cleaned.match(/^0*(\d{1,5})\/(\d{4}-\d{2})$/);
  if (dashMatch) {
    return `${dashMatch[1]}/${dashMatch[2]}`;
  }

  return cleaned;
}

export function deduplicateDiscoveredItems(
  items: RawDiscoveredItem[],
): RawDiscoveredItem[] {
  const map = new Map<string, RawDiscoveredItem>();
  for (const item of items) {
    const normalizedAd = normalizeAdNumber(item.adNumber);
    const normalizedTitle = normalizeGujaratiText(item.title);
    const key =
      item.kind === "recruitment"
        ? normalizedAd
          ? `${item.authorityCode}::REC::${normalizedAd}`
          : `${item.authorityCode}::REC::${toSlug(normalizedTitle)}`
        : `${item.authorityCode}::${item.kind.toUpperCase()}::${normalizedAd ?? "NOAD"}::${item.pdfUrl ?? computeSha256(normalizedTitle).slice(0, 12)}`;

    const existing = map.get(key);
    if (!existing) {
      map.set(key, {
        ...item,
        adNumber: normalizedAd,
        title: normalizedTitle,
      });
    } else {
      // Merge complementary fields across portals (e.g. OJAS deadline + GPSC PDF)
      map.set(key, {
        ...existing,
        pdfUrl: existing.pdfUrl ?? item.pdfUrl,
        htmlDeadlineText: existing.htmlDeadlineText ?? item.htmlDeadlineText,
      });
    }
  }
  return Array.from(map.values());
}

const INGESTION_LEASE_ID = "sync-sources";

export function computeRetryBackoffMs(
  attempts: number,
  retryAfterSec?: number | null,
  jitterFactor = Math.random()
): number {
  if (retryAfterSec && retryAfterSec > 0) {
    return Math.min(retryAfterSec * 1000, 24 * 60 * 60 * 1000);
  }
  const baseMs = 60_000 * Math.pow(2, Math.max(0, attempts - 1));
  const cappedMs = Math.min(baseMs, 6 * 60 * 60 * 1000);
  const jitterMs = Math.floor(cappedMs * 0.2 * Math.max(0, Math.min(1, jitterFactor)));
  return cappedMs + jitterMs;
}

export async function processPendingExtractionQueue(options?: {
  maxJobs?: number;
  maxAttempts?: number;
  leaseOwner?: string;
}): Promise<{
  processed: number;
  succeeded: number;
  failed: number;
  exhausted: number;
}> {
  const controls = getProductionFeatureControls();
  if (!isDatabaseConfigured() || !isGeminiConfigured() || !controls.pdfDownloadEnabled || !controls.geminiProcessingEnabled) {
    return { processed: 0, succeeded: 0, failed: 0, exhausted: 0 };
  }
  const maxJobs = options?.maxJobs ?? 5;
  const maxAttempts = options?.maxAttempts ?? 5;
  const now = new Date();

  const dueJobs = await prisma.extractionJob.findMany({
    where: {
      status: { in: ["pending", "failed"] },
      attempts: { lt: maxAttempts },
      OR: [{ nextRetryAt: null }, { nextRetryAt: { lte: now } }],
    },
    include: { sourceDocument: { include: { source: { select: { code: true } } } } },
    orderBy: [{ nextRetryAt: "asc" }, { createdAt: "asc" }],
    take: maxJobs,
  });

  let processed = 0;
  let succeeded = 0;
  let failed = 0;
  let exhausted = 0;

  for (const job of dueJobs) {
    if (options?.leaseOwner) {
      const owns = await verifyIngestionLeaseOwner(options.leaseOwner);
      if (!owns) throw new LeaseConflictError();
    }

    const sourceCode = job.sourceDocument.source?.code as SourceCode | undefined;
    if (
      sourceCode &&
      (!isPdfProcessingAllowed(sourceCode) ||
        !isGeminiProcessingAllowedForSource(sourceCode))
    ) {
      await prisma.extractionJob.update({
        where: { id: job.id },
        data: {
          status: "failed",
          errorMessage: `Blocked by source compliance policy for ${sourceCode}.`,
          nextRetryAt: null,
        },
      });
      continue;
    }

    const claimed = await prisma.extractionJob.updateMany({
      where: { id: job.id, status: job.status, attempts: job.attempts },
      data: { status: "running" },
    });
    if (claimed.count === 0) continue;

    processed += 1;
    const pdf = await downloadOfficialPdfSafely(job.sourceDocument.url);
    if (!pdf.ok || !pdf.buffer) {
      const nextAttempts = job.attempts + 1;
      const isExhausted = nextAttempts >= maxAttempts;
      if (isExhausted) exhausted += 1;
      else failed += 1;

      await prisma.extractionJob.update({
        where: { id: job.id },
        data: {
          status: "failed",
          attempts: nextAttempts,
          errorMessage: pdf.error ?? "PDF download failed",
          nextRetryAt: isExhausted
            ? null
            : new Date(Date.now() + computeRetryBackoffMs(nextAttempts)),
        },
      });
      continue;
    }

    const result = await extractRecruitmentFromPdfBytes(
      pdf.buffer,
      job.sourceDocumentId
    );
    if (result.data) {
      if (options?.leaseOwner) {
        const ownsBeforePublish = await verifyIngestionLeaseOwner(options.leaseOwner);
        if (!ownsBeforePublish) throw new LeaseConflictError();
      }
      const sha256 = computeSha256(pdf.buffer);
      const linkedRecs = await prisma.recruitment.findMany({
        where: {
          OR: [
            { sourceUrl: job.sourceDocument.url },
            { documents: { some: { url: job.sourceDocument.url } } },
          ],
        },
        select: { id: true },
      });
      for (const rec of linkedRecs) {
        const htmlClose = await prisma.importantDate.findFirst({
          where: { recruitmentId: rec.id, kind: "application_close" },
          select: { dateIso: true },
        });
        await publishExtractionToRecruitment({
          recruitmentId: rec.id,
          extracted: result.data,
          htmlDeadlineIso: htmlClose?.dateIso ?? null,
          sourceDocUrl: job.sourceDocument.url,
          documentHash: sha256,
          leaseOwner: options?.leaseOwner,
        });
      }
      await prisma.extractionJob.update({
        where: { id: job.id },
        data: {
          status: "succeeded",
          errorMessage: null,
          nextRetryAt: null,
        },
      });
      succeeded += 1;
    } else {
      const nextAttempts = job.attempts + 1;
      const isExhausted = nextAttempts >= maxAttempts;
      if (isExhausted) exhausted += 1;
      else failed += 1;
      await prisma.extractionJob.update({
        where: { id: job.id },
        data: {
          status: "failed",
          attempts: nextAttempts,
          errorMessage: result.error ?? "Extraction failed",
          nextRetryAt: isExhausted
            ? null
            : new Date(Date.now() + computeRetryBackoffMs(nextAttempts)),
        },
      });
    }
  }

  logEvent("info", "ingestion.queue.processed", {
    processed,
    succeeded,
    failed,
    exhausted,
  });
  return { processed, succeeded, failed, exhausted };
}

export async function publishExtractionToRecruitment(params: {
  recruitmentId: string;
  extracted: NonNullable<Awaited<ReturnType<typeof extractRecruitmentFromPdfBytes>>["data"]>;
  htmlDeadlineIso: string | null;
  sourceDocUrl: string;
  documentHash: string;
  leaseOwner?: string;
}): Promise<{ preservedVerified: boolean }> {
  const {
    recruitmentId,
    extracted,
    htmlDeadlineIso,
    sourceDocUrl,
    documentHash,
    leaseOwner,
  } = params;

  const validation = validateExtractedRecruitment(extracted, htmlDeadlineIso, {
    sourceDocUrl,
    documentHash,
  });

  if (leaseOwner) {
    const stillOwnsLease = await verifyIngestionLeaseOwner(leaseOwner);
    if (!stillOwnsLease) {
      throw new LeaseConflictError("Ingestion lease expired before publishing");
    }
  }

  return prisma.$transaction(async (tx) => {
    const existingRec = await tx.recruitment.findUnique({
      where: { id: recruitmentId },
      select: { verificationState: true, fieldEvidenceJson: true },
    });

    if (existingRec?.verificationState === "VERIFIED") {
      const priorEvidence =
        existingRec.fieldEvidenceJson &&
        typeof existingRec.fieldEvidenceJson === "object" &&
        !Array.isArray(existingRec.fieldEvidenceJson)
          ? (existingRec.fieldEvidenceJson as Record<string, unknown>)
          : {};

      await tx.recruitment.update({
        where: { id: recruitmentId },
        data: {
          fieldEvidenceJson: {
            ...priorEvidence,
            _candidateExtraction: {
              capturedAt: new Date().toISOString(),
              sourceDocUrl,
              documentHash,
              pdfPageEvidence: extracted.pdfPageEvidence ?? null,
              fieldEvidence: validation.fieldEvidence,
            },
          } as unknown as Prisma.InputJsonValue,
        },
      });

      const existingConflict = await tx.verificationIssue.findFirst({
        where: {
          recruitmentId,
          field: "postExtractionConflict",
          resolved: false,
        },
        select: { id: true },
      });
      if (!existingConflict) {
        await tx.verificationIssue.create({
          data: {
            recruitmentId,
            field: "postExtractionConflict",
            severity: "warning",
            message:
              "New extraction arrived for an already VERIFIED record; verified fields were preserved and candidate evidence was stored for review.",
          },
        });
      }
      return { preservedVerified: true };
    }

    await tx.recruitment.update({
      where: { id: recruitmentId },
      data: {
        verificationState: validation.verificationState,
        pdfPageEvidence: extracted.pdfPageEvidence,
        fieldEvidenceJson:
          validation.fieldEvidence as unknown as Prisma.InputJsonValue,
      },
    });

    if (extracted.vacanciesTotal !== null) {
      await tx.vacancy.upsert({
        where: { recruitmentId },
        create: {
          recruitmentId,
          total: extracted.vacanciesTotal,
        },
        update: { total: extracted.vacanciesTotal },
      });
    }

    if (extracted.salaryDisplay) {
      await tx.salary.upsert({
        where: { recruitmentId },
        create: {
          recruitmentId,
          displayLabel: extracted.salaryDisplay,
        },
        update: { displayLabel: extracted.salaryDisplay },
      });
    }

    if (extracted.generalFee) {
      await tx.applicationFee.upsert({
        where: { recruitmentId },
        create: {
          recruitmentId,
          generalFee: extracted.generalFee,
          reservedFee: extracted.reservedFee ?? null,
        },
        update: {
          generalFee: extracted.generalFee,
          reservedFee: extracted.reservedFee ?? null,
        },
      });
    }

    if (extracted.qualificationSummary || extracted.ageCutoffDateIso) {
      await tx.eligibilityRule.upsert({
        where: { recruitmentId },
        create: {
          recruitmentId,
          educationSummary: extracted.qualificationSummary,
          minAge: extracted.minAge,
          maxAgeGeneral: extracted.maxAgeGeneral,
          ageCutoffDateIso: extracted.ageCutoffDateIso ?? null,
          cutoffDateIso: extracted.ageCutoffDateIso ?? null,
        },
        update: {
          educationSummary: extracted.qualificationSummary ?? undefined,
          minAge: extracted.minAge,
          maxAgeGeneral: extracted.maxAgeGeneral,
          ageCutoffDateIso: extracted.ageCutoffDateIso ?? null,
          cutoffDateIso: extracted.ageCutoffDateIso ?? null,
        },
      });
    }

    const datePairs: Array<{ kind: string; iso: string | null }> = [
      { kind: "application_start", iso: extracted.applicationStartIso },
      { kind: "application_close", iso: extracted.applicationDeadlineIso },
      { kind: "fee_deadline", iso: extracted.feeDeadlineIso },
      { kind: "exam", iso: extracted.examDateIso },
    ];
    for (const dp of datePairs) {
      if (!dp.iso) continue;
      const exists = await tx.importantDate.findFirst({
        where: { recruitmentId, kind: dp.kind },
      });
      if (!exists) {
        await tx.importantDate.create({
          data: {
            recruitmentId,
            kind: dp.kind,
            dateIso: dp.iso,
            certainty:
              dp.kind === "application_close" && htmlDeadlineIso === dp.iso
                ? "confirmed"
                : "tentative",
          },
        });
      }
    }

    await tx.verificationIssue.deleteMany({
      where: { recruitmentId, resolved: false },
    });
    for (const issue of validation.issues) {
      await tx.verificationIssue.create({
        data: {
          recruitmentId,
          field: issue.field,
          severity: issue.severity,
          message: issue.message,
        },
      });
    }

    return { preservedVerified: false };
  });
}

export async function acquireIngestionLease(
  owner: string,
  ttlMs = 8 * 60 * 1000,
): Promise<boolean> {
  const now = new Date();
  const expiresAt = new Date(now.getTime() + ttlMs);
  const rows = await prisma.$queryRaw<{ owner: string }[]>`
    INSERT INTO "IngestionLock" ("id", "owner", "acquiredAt", "expiresAt")
    VALUES (${INGESTION_LEASE_ID}, ${owner}, ${now}, ${expiresAt})
    ON CONFLICT ("id") DO UPDATE
      SET "owner" = EXCLUDED."owner",
          "acquiredAt" = EXCLUDED."acquiredAt",
          "expiresAt" = EXCLUDED."expiresAt"
      WHERE "IngestionLock"."expiresAt" < NOW()
    RETURNING "owner"
  `;
  return rows[0]?.owner === owner;
}

export async function renewIngestionLease(
  owner: string,
  ttlMs = 8 * 60 * 1000,
): Promise<boolean> {
  const expiresAt = new Date(Date.now() + ttlMs);
  const res = await prisma.ingestionLock.updateMany({
    where: { id: INGESTION_LEASE_ID, owner, expiresAt: { gt: new Date() } },
    data: { expiresAt },
  });
  return res.count > 0;
}

export async function verifyIngestionLeaseOwner(owner: string): Promise<boolean> {
  const row = await prisma.ingestionLock.findUnique({
    where: { id: INGESTION_LEASE_ID },
  });
  return Boolean(row && row.owner === owner && row.expiresAt > new Date());
}

export async function releaseIngestionLease(owner: string): Promise<void> {
  await prisma.ingestionLock.deleteMany({
    where: { id: INGESTION_LEASE_ID, owner },
  });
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

  const leaseOwner = `worker-${startedAt.getTime()}-${Math.random().toString(36).slice(2, 8)}`;
  const gotLock = await acquireIngestionLease(leaseOwner);
  if (!gotLock) {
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

  try {
    const requestedAdapters = options?.sourceCodes?.length
      ? ALL_SOURCE_ADAPTERS.filter((a) => options.sourceCodes!.includes(a.code))
      : ALL_SOURCE_ADAPTERS;

    const adapters = requestedAdapters.filter((a) =>
      isAutomatedIngestionAllowed(a.code)
    );
    const skippedCompliance = requestedAdapters.filter(
      (a) => !isAutomatedIngestionAllowed(a.code)
    );

    const errors: { source: SourceCode; message: string }[] = skippedCompliance.map(
      (a) => {
        logEvent("info", "source.compliance.skipped", {
          sourceCode: a.code,
          reason: "Disabled by compliance registry or SOURCE_INGESTION_ENABLED",
        });
        return {
          source: a.code,
          message:
            "Skipped: automated access disabled by source compliance policy or SOURCE_INGESTION_ENABLED=false",
        };
      }
    );

    if (adapters.length === 0) {
      return {
        runStartedAt: startedAt.toISOString(),
        skippedOverlap: false,
        sourcesAttempted: 0,
        sourcesSucceeded: 0,
        recordsDiscovered: 0,
        recordsStored: 0,
        pdfsExtracted: 0,
        errors,
      };
    }

    const settled = await Promise.allSettled(
      adapters.map((adapter) => adapter.discover()),
    );

    let sourcesSucceeded = 0;
    let recordsDiscovered = 0;
    let recordsStored = 0;
    let pdfsExtracted = 0;

    for (let i = 0; i < adapters.length; i++) {
      const adapter = adapters[i];
      const outcome = settled[i];
      const renewed = await renewIngestionLease(leaseOwner);
      if (!renewed) {
        throw new LeaseConflictError("Ingestion lease lost before processing source");
      }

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
        maxItems,
      );
      recordsDiscovered += deduped.length;

      let storedForSource = 0;
      for (const item of deduped) {
        try {
          const itemAuthCode = item.authorityCode || adapter.code;
          const authority = await prisma.recruitingAuthority.upsert({
            where: { code: itemAuthCode },
            create: {
              code: itemAuthCode,
              name: itemAuthCode,
              portalUrl: adapter.baseUrl,
            },
            update: {},
          });

          const adNo =
            item.adNumber ??
            `AUTO-${computeSha256(`${itemAuthCode}:${item.title}`).slice(0, 12)}`;
          const baseSlug = toSlug(`${itemAuthCode}-${adNo}`);

          if (item.kind === "corrigendum" || item.kind === "update") {
            const lowerTitle = item.title.toLowerCase();
            const updateCategory =
              item.kind === "corrigendum"
                ? "corrigendum"
                : lowerTitle.includes("admit") || lowerTitle.includes("call letter")
                  ? "admit-cards"
                  : lowerTitle.includes("answer key") ||
                      lowerTitle.includes("response sheet")
                    ? "answer-keys"
                    : lowerTitle.includes("result") ||
                        lowerTitle.includes("selection list") ||
                        lowerTitle.includes("waiting list") ||
                        lowerTitle.includes("recommendation")
                      ? "results"
                      : lowerTitle.includes("document") ||
                          lowerTitle.includes("counselling") ||
                          lowerTitle.includes("scrutiny")
                        ? "document-verification"
                        : "exam-schedule";

            const linkedRecruitment = item.adNumber
              ? await prisma.recruitment.findUnique({
                  where: {
                    authorityId_adNumber: {
                      authorityId: authority.id,
                      adNumber: item.adNumber,
                    },
                  },
                  select: { id: true },
                })
              : null;

            const uniqueUpdateHash = computeSha256(
              `${itemAuthCode}:${updateCategory}:${item.pdfUrl ?? item.title}`,
            ).slice(0, 10);
            const updateSlug = `${baseSlug}-${updateCategory}-${uniqueUpdateHash}`;

            await prisma.recruitmentUpdate.upsert({
              where: { slug: updateSlug },
              create: {
                slug: updateSlug,
                authorityId: authority.id,
                recruitmentId: linkedRecruitment?.id ?? null,
                category: updateCategory,
                title: item.title,
                shortDescription: `${updateCategory.replace(/-/g, " ")} notice from ${itemAuthCode}`,
                officialPdfUrl: item.pdfUrl ?? item.listingUrl,
                sourceUrl: item.listingUrl,
                verificationState: "NEEDS_REVIEW",
              },
              update: {
                title: item.title,
                recruitmentId: linkedRecruitment?.id ?? undefined,
                officialPdfUrl: item.pdfUrl ?? item.listingUrl,
                sourceUrl: item.listingUrl,
              },
            });
            storedForSource += 1;
            continue;
          }

          const htmlDeadlineIso =
            item.htmlDeadlineText &&
            /^\d{4}-\d{2}-\d{2}$/.test(item.htmlDeadlineText)
              ? item.htmlDeadlineText
              : null;

          const recruitment = await prisma.$transaction(async (tx) => {
            const rec = await tx.recruitment.upsert({
              where: {
                authorityId_adNumber: {
                  authorityId: authority.id,
                  adNumber: adNo,
                },
              },
              create: {
                slug: baseSlug,
                authorityId: authority.id,
                adNumber: adNo,
                title: item.title,
                department: itemAuthCode,
                publishedAtIso: item.publishedAtIso ?? null,
                sourceUrl: item.pdfUrl ?? item.listingUrl,
                verificationState: "PENDING",
                lastSyncedAt: new Date(),
              },
              update: {
                publishedAtIso: item.publishedAtIso ?? undefined,
                lastSyncedAt: new Date(),
              },
            });

            if (htmlDeadlineIso) {
              const existingClose = await tx.importantDate.findFirst({
                where: { recruitmentId: rec.id, kind: "application_close" },
              });
              if (!existingClose) {
                await tx.importantDate.create({
                  data: {
                    recruitmentId: rec.id,
                    kind: "application_close",
                    dateIso: htmlDeadlineIso,
                    certainty: "confirmed",
                  },
                });
              }
              const existingCal = await tx.calendarEvent.findFirst({
                where: { recruitmentId: rec.id, eventType: "application_close" },
              });
              if (!existingCal) {
                await tx.calendarEvent.create({
                  data: {
                    recruitmentId: rec.id,
                    title: `${item.title.slice(0, 120)} — Application Deadline`,
                    dateIso: htmlDeadlineIso,
                    eventType: "application_close",
                    status: "confirmed",
                    officialUrl: item.pdfUrl ?? item.listingUrl,
                    verificationState: "PENDING",
                  },
                });
              }
            }

            if (item.pdfUrl) {
              const existingDoc = await tx.recruitmentDocument.findFirst({
                where: { recruitmentId: rec.id, url: item.pdfUrl },
              });
              if (!existingDoc) {
                await tx.recruitmentDocument.create({
                  data: {
                    recruitmentId: rec.id,
                    kind: "notification",
                    title: item.title.slice(0, 180),
                    url: item.pdfUrl,
                    verificationState: "PENDING",
                  },
                });
              }
            }

            return rec;
          });

          // Bounded Gemini PDF extraction + cross-check validation (with SSRF guard, compliance check & streaming cap)
          if (
            item.pdfUrl &&
            isAllowedOfficialUrl(item.pdfUrl) &&
            isPdfProcessingAllowed(adapter.code) &&
            isGeminiConfigured() &&
            pdfsExtracted < maxPdfs
          ) {
            const pdfDownload = await downloadOfficialPdfSafely(item.pdfUrl, {
              maxBytes: 4 * 1024 * 1024,
              timeoutMs: 12_000,
            });
            if (pdfDownload.ok && pdfDownload.buffer) {
              const sha256 = computeSha256(pdfDownload.buffer);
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
                pdfDownload.buffer,
                sourceDoc.id,
              );
              if (extraction.data) {
                if (!extraction.cached) {
                  pdfsExtracted += 1;
                }
                await publishExtractionToRecruitment({
                  recruitmentId: recruitment.id,
                  extracted: extraction.data,
                  htmlDeadlineIso,
                  sourceDocUrl: item.pdfUrl,
                  documentHash: sha256,
                  leaseOwner,
                });
              }
            }
          } else if (item.pdfUrl && isAllowedOfficialUrl(item.pdfUrl)) {
            // Enqueue deferred extraction so remaining PDFs are never starved
            const pendingHash = `pending-${computeSha256(item.pdfUrl)}`;
            const sourceDoc = await prisma.sourceDocument.upsert({
              where: { sha256: pendingHash },
              create: {
                sourceId: dataSource.id,
                url: item.pdfUrl,
                sha256: pendingHash,
              },
              update: {},
            });
            const existingJob = await prisma.extractionJob.findFirst({
              where: {
                sourceDocumentId: sourceDoc.id,
                status: { in: ["pending", "running", "succeeded"] },
              },
              select: { id: true },
            });
            if (!existingJob) {
              await prisma.extractionJob.create({
                data: {
                  sourceDocumentId: sourceDoc.id,
                  model: process.env.GEMINI_MODEL ?? "gemini-2.5-flash",
                  status: "pending",
                },
              });
            }
          }

          storedForSource += 1;
        } catch (itemErr) {
          errors.push({
            source: adapter.code,
            message:
              itemErr instanceof Error
                ? `Item error: ${itemErr.message}`
                : "Item processing failed",
          });
        }
      }

      recordsStored += storedForSource;

      await prisma.scrapeRun.update({
        where: { id: runRecord.id },
        data: {
          finishedAt: new Date(),
          status: "succeeded",
          recordsDiscovered: deduped.length,
          recordsPublished: storedForSource,
        },
      });

      await prisma.dataSource.update({
        where: { id: dataSource.id },
        data: {
          lastStatus: "succeeded",
          lastSuccessAt: new Date(),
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
  } finally {
    await releaseIngestionLease(leaseOwner);
  }
}
