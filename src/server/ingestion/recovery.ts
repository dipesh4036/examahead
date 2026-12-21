import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { isDatabaseConfigured } from "@/lib/env";
import { extractDeterministicRecruitmentFields } from "@/server/extraction/deterministic-parser";
import type { ExtractedPdfPage } from "@/server/extraction/pdf-reader";
import { extractTextFromPdfBytes } from "@/server/extraction/pdf-reader";
import { downloadOfficialPdfSafely } from "@/server/sources/http-client";

export interface FieldCoverageSnapshot {
  totalRecruitments: number;
  vacanciesTotal: number;
  educationSummary: number;
  ageLimits: number;
  salary: number;
  fees: number;
  appStart: number;
  appClose: number;
  feeDate: number;
  examDate: number;
}

export interface PdfAuditStats {
  pdfsAttempted: number;
  pdfsDownloaded: number;
  pdfsExtractedText: number;
  pdfsScannedOrEmpty: number;
  pdfsFailed: Array<{ url: string; reason: string }>;
}

export async function measureRecruitmentFieldCoverage(): Promise<FieldCoverageSnapshot> {
  if (!isDatabaseConfigured()) {
    return {
      totalRecruitments: 0,
      vacanciesTotal: 0,
      educationSummary: 0,
      ageLimits: 0,
      salary: 0,
      fees: 0,
      appStart: 0,
      appClose: 0,
      feeDate: 0,
      examDate: 0,
    };
  }
  const rows = await prisma.recruitment.findMany({
    include: {
      vacancy: true,
      eligibilityRule: true,
      salary: true,
      applicationFee: true,
      importantDates: true,
    },
  });
  return {
    totalRecruitments: rows.length,
    vacanciesTotal: rows.filter((r) => r.vacancy?.total != null).length,
    educationSummary: rows.filter((r) => Boolean(r.eligibilityRule?.educationSummary)).length,
    ageLimits: rows.filter(
      (r) => r.eligibilityRule?.minAge != null || r.eligibilityRule?.maxAgeGeneral != null
    ).length,
    salary: rows.filter(
      (r) => Boolean(r.salary?.displayLabel || r.salary?.regularPayScale || r.salary?.monthlyMin)
    ).length,
    fees: rows.filter(
      (r) => Boolean(r.applicationFee?.generalFee || r.applicationFee?.reservedFee)
    ).length,
    appStart: rows.filter((r) =>
      r.importantDates.some((d) => d.kind === "application_start")
    ).length,
    appClose: rows.filter((r) =>
      r.importantDates.some((d) => d.kind === "application_close")
    ).length,
    feeDate: rows.filter((r) =>
      r.importantDates.some((d) => d.kind === "fee_deadline" || d.kind === "fee_last_date")
    ).length,
    examDate: rows.filter((r) =>
      r.importantDates.some((d) => d.kind === "exam" || d.kind === "exam_date")
    ).length,
  };
}

/**
 * Idempotent, non-destructive recovery pass for an isolated/local DB.
 * - Never overwrites VERIFIED records or already-populated non-null fields.
 * - Fills missing fields inside existing partial records (Vacancy, EligibilityRule, Salary, ApplicationFee, ImportantDate).
 * - Optionally downloads and parses attached notification PDFs with `unpdf` + OCR fallback.
 */
export async function runIdempotentRecruitmentRecovery(options?: {
  fetchPdfs?: boolean;
  pdfLimit?: number;
}): Promise<{
  scanned: number;
  recoveredCount: number;
  before: FieldCoverageSnapshot;
  after: FieldCoverageSnapshot;
  pdfStats: PdfAuditStats;
}> {
  const fetchPdfs = options?.fetchPdfs ?? false;
  const pdfLimit = options?.pdfLimit ?? 40;
  const before = await measureRecruitmentFieldCoverage();

  const rows = await prisma.recruitment.findMany({
    include: {
      vacancy: true,
      eligibilityRule: true,
      salary: true,
      applicationFee: true,
      importantDates: true,
      documents: true,
    },
  });

  const pdfStats: PdfAuditStats = {
    pdfsAttempted: 0,
    pdfsDownloaded: 0,
    pdfsExtractedText: 0,
    pdfsScannedOrEmpty: 0,
    pdfsFailed: [],
  };

  let recoveredCount = 0;

  for (const row of rows) {
    if (row.verificationState === "VERIFIED") continue;

    let pdfText = "";
    let pdfPages: ExtractedPdfPage[] | undefined;
    let evidenceUrl = row.sourceUrl;

    if (fetchPdfs && pdfStats.pdfsAttempted < pdfLimit) {
      const pdfDoc = row.documents.find(
        (d) => d.kind === "notification" || /\.pdf(\?|$)/i.test(d.url)
      );
      if (pdfDoc) {
        pdfStats.pdfsAttempted++;
        try {
          const dl = await downloadOfficialPdfSafely(pdfDoc.url, {
            maxBytes: 12 * 1024 * 1024,
            timeoutMs: 25_000,
          });
          if (!dl.ok || !dl.buffer) {
            pdfStats.pdfsFailed.push({
              url: pdfDoc.url,
              reason: dl.error ?? "PDF download returned empty",
            });
          } else {
            pdfStats.pdfsDownloaded++;
            const parsedPdf = await extractTextFromPdfBytes(dl.buffer, {
              maxPages: 15,
              batchSize: 5,
              perPageTimeoutMs: 15_000,
            });
            if (!parsedPdf.isScannedOrEmpty && parsedPdf.text.length >= 40) {
              pdfText = parsedPdf.text;
              pdfPages = parsedPdf.pages;
              pdfStats.pdfsExtractedText++;
              evidenceUrl = pdfDoc.url;
            } else {
              pdfStats.pdfsScannedOrEmpty++;
            }
          }
        } catch (err) {
          pdfStats.pdfsFailed.push({
            url: pdfDoc.url,
            reason: err instanceof Error ? err.message : "Download failed",
          });
        }
      }
    }

    const combinedText = [pdfText, row.title, row.titleGu, row.description]
      .filter(Boolean)
      .join("\n");
    if (!combinedText.trim()) continue;

    const extracted = extractDeterministicRecruitmentFields(combinedText, pdfPages);
    let touched = false;

    // 1. Vacancy (create or fill missing subfields in partial record)
    if (!row.vacancy && extracted.vacanciesTotal !== null) {
      await prisma.vacancy.create({
        data: {
          recruitmentId: row.id,
          total: extracted.vacanciesTotal,
          general: extracted.vacancyGeneral,
          ews: extracted.vacancyEws,
          sebc: extracted.vacancySebc,
          sc: extracted.vacancySc,
          st: extracted.vacancySt,
        },
      });
      touched = true;
    } else if (row.vacancy) {
      const patch: Prisma.VacancyUpdateInput = {};
      if (row.vacancy.total == null && extracted.vacanciesTotal !== null) {
        patch.total = extracted.vacanciesTotal;
      }
      if (row.vacancy.general == null && extracted.vacancyGeneral !== null) {
        patch.general = extracted.vacancyGeneral;
      }
      if (row.vacancy.ews == null && extracted.vacancyEws !== null) {
        patch.ews = extracted.vacancyEws;
      }
      if (row.vacancy.sebc == null && extracted.vacancySebc !== null) {
        patch.sebc = extracted.vacancySebc;
      }
      if (row.vacancy.sc == null && extracted.vacancySc !== null) {
        patch.sc = extracted.vacancySc;
      }
      if (row.vacancy.st == null && extracted.vacancySt !== null) {
        patch.st = extracted.vacancySt;
      }
      if (Object.keys(patch).length > 0) {
        await prisma.vacancy.update({ where: { id: row.vacancy.id }, data: patch });
        touched = true;
      }
    }

    // 2. EligibilityRule (create or fill missing subfields)
    if (
      !row.eligibilityRule &&
      (extracted.qualificationSummary ||
        extracted.minAge !== null ||
        extracted.maxAgeGeneral !== null)
    ) {
      await prisma.eligibilityRule.create({
        data: {
          recruitmentId: row.id,
          educationSummary: extracted.qualificationSummary,
          minAge: extracted.minAge,
          maxAgeGeneral: extracted.maxAgeGeneral,
        },
      });
      touched = true;
    } else if (row.eligibilityRule) {
      const patch: Prisma.EligibilityRuleUpdateInput = {};
      if (!row.eligibilityRule.educationSummary && extracted.qualificationSummary) {
        patch.educationSummary = extracted.qualificationSummary;
      }
      if (row.eligibilityRule.minAge == null && extracted.minAge !== null) {
        patch.minAge = extracted.minAge;
      }
      if (row.eligibilityRule.maxAgeGeneral == null && extracted.maxAgeGeneral !== null) {
        patch.maxAgeGeneral = extracted.maxAgeGeneral;
      }
      if (Object.keys(patch).length > 0) {
        await prisma.eligibilityRule.update({
          where: { id: row.eligibilityRule.id },
          data: patch,
        });
        touched = true;
      }
    }

    // 3. Salary (create or fill missing subfields)
    if (!row.salary && extracted.salaryDisplay) {
      await prisma.salary.create({
        data: {
          recruitmentId: row.id,
          displayLabel: extracted.salaryDisplay,
          monthlyMin: extracted.monthlyNumericMin,
          fixedPayPeriod: extracted.fixedPayPeriod,
          regularPayScale: extracted.regularPayScale,
        },
      });
      touched = true;
    } else if (row.salary) {
      const patch: Prisma.SalaryUpdateInput = {};
      if (!row.salary.displayLabel && extracted.salaryDisplay) {
        patch.displayLabel = extracted.salaryDisplay;
      }
      if (row.salary.monthlyMin == null && extracted.monthlyNumericMin !== null) {
        patch.monthlyMin = extracted.monthlyNumericMin;
      }
      if (!row.salary.fixedPayPeriod && extracted.fixedPayPeriod) {
        patch.fixedPayPeriod = extracted.fixedPayPeriod;
      }
      if (!row.salary.regularPayScale && extracted.regularPayScale) {
        patch.regularPayScale = extracted.regularPayScale;
      }
      if (Object.keys(patch).length > 0) {
        await prisma.salary.update({ where: { id: row.salary.id }, data: patch });
        touched = true;
      }
    }

    // 4. ApplicationFee (create or fill missing subfields)
    if (!row.applicationFee && (extracted.generalFee || extracted.reservedFee)) {
      await prisma.applicationFee.create({
        data: {
          recruitmentId: row.id,
          generalFee: extracted.generalFee ?? "Refer official notification",
          reservedFee: extracted.reservedFee ?? "Refer official notification",
          refundPolicy: "As per authority rules",
        },
      });
      touched = true;
    } else if (row.applicationFee) {
      const patch: Prisma.ApplicationFeeUpdateInput = {};
      if (
        (!row.applicationFee.generalFee ||
          row.applicationFee.generalFee === "Refer official notification") &&
        extracted.generalFee
      ) {
        patch.generalFee = extracted.generalFee;
      }
      if (
        (!row.applicationFee.reservedFee ||
          row.applicationFee.reservedFee === "Refer official notification") &&
        extracted.reservedFee
      ) {
        patch.reservedFee = extracted.reservedFee;
      }
      if (Object.keys(patch).length > 0) {
        await prisma.applicationFee.update({
          where: { id: row.applicationFee.id },
          data: patch,
        });
        touched = true;
      }
    }

    // 5. ImportantDates (add missing date kinds)
    const existingKinds = new Set(row.importantDates.map((d) => d.kind));
    const datePairs: Array<[string, string | null]> = [
      ["application_start", extracted.applicationStartIso],
      ["application_close", extracted.applicationDeadlineIso],
      ["fee_deadline", extracted.feeDeadlineIso],
      ["exam", extracted.examDateIso],
    ];
    for (const [kind, iso] of datePairs) {
      if (iso && !existingKinds.has(kind)) {
        await prisma.importantDate.create({
          data: {
            recruitmentId: row.id,
            kind,
            dateIso: iso,
            certainty: "tentative",
          },
        });
        touched = true;
      }
    }

    // Preserve field-level source evidence & detect conflicts without overwriting verified values
    if (touched) {
      const isLegacyArray = Array.isArray(row.fieldEvidenceJson);
      const prevEvidence =
        !isLegacyArray &&
        row.fieldEvidenceJson &&
        typeof row.fieldEvidenceJson === "object"
          ? (row.fieldEvidenceJson as Record<string, unknown>)
          : isLegacyArray
            ? { legacyEvidence: row.fieldEvidenceJson }
            : {};
      const prevFields =
        prevEvidence.fields && typeof prevEvidence.fields === "object"
          ? (prevEvidence.fields as Record<string, unknown>)
          : {};

      const nextFields: Record<string, unknown> = { ...prevFields };
      for (const item of extracted.fieldEvidence) {
        if (!nextFields[item.field]) {
          nextFields[item.field] = {
            value: item.value,
            sourceUrl: evidenceUrl,
            pageNumber: item.pageNumber,
            supportingText: item.supportingText,
            method: item.method,
            confidence: item.confidence,
            extractedAt: new Date().toISOString(),
          };
        }
      }

      const conflicts: Array<{ field: string; existing: unknown; extracted: unknown }> = [];
      const existingClose = row.importantDates.find((d) => d.kind === "application_close")?.dateIso;
      if (
        existingClose &&
        extracted.applicationDeadlineIso &&
        existingClose !== extracted.applicationDeadlineIso
      ) {
        conflicts.push({
          field: "applicationDeadline",
          existing: existingClose,
          extracted: extracted.applicationDeadlineIso,
        });
      }

      await prisma.recruitment.update({
        where: { id: row.id },
        data: {
          ...(conflicts.length > 0 ? { verificationState: "NEEDS_REVIEW" } : {}),
          fieldEvidenceJson: {
            ...prevEvidence,
            fields: nextFields,
            ...(conflicts.length > 0 ? { conflicts } : {}),
          } as Prisma.InputJsonValue,
        },
      });
      recoveredCount++;
    }
  }

  const after = await measureRecruitmentFieldCoverage();
  return { scanned: rows.length, recoveredCount, before, after, pdfStats };
}
