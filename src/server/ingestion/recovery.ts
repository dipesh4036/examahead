import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { isDatabaseConfigured } from "@/lib/env";
import { isPdfProcessingAllowed } from "@/server/compliance/source-registry";
import { extractDeterministicRecruitmentFields } from "@/server/extraction/deterministic-parser";
import {
  classifyPdfDocument,
  type PdfDocumentCategory,
} from "@/server/extraction/pdf-classifier";
import type {
  ExtractedPdfPage,
  OcrPageDiagnostic,
} from "@/server/extraction/pdf-reader";
import {
  extractAllPdfPagesResumable,
  sanitizeOcrErrorReason,
} from "@/server/extraction/pdf-reader";
import { downloadOfficialPdfSafely } from "@/server/sources/http-client";
import type { SourceCode } from "@/server/sources/types";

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

export interface PerDocumentExtractionResult {
  recruitmentId: string;
  authorityCode: string;
  title: string;
  pdfUrl: string | null;
  documentCategory: PdfDocumentCategory;
  status:
    | "extracted"
    | "skipped_compliance"
    | "skipped_non_recruitment"
    | "download_failed"
    | "scanned_or_empty"
    | "no_pdf";
  pageCount: number;
  processedPages: number;
  completed: boolean;
  method: "unpdf" | "ocr" | "mixed" | "none";
  failedPages: number[];
  diagnostics: OcrPageDiagnostic[];
  errorReason: string | null;
}

export interface PdfAuditStats {
  pdfsAttempted: number;
  pdfsDownloaded: number;
  pdfsExtractedText: number;
  pdfsScannedOrEmpty: number;
  pdfsSkippedCompliance: number;
  pdfsSkippedNonRecruitment: number;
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
  maxTotalPages?: number;
  respectComplianceRegistry?: boolean;
}): Promise<{
  scanned: number;
  recoveredCount: number;
  before: FieldCoverageSnapshot;
  after: FieldCoverageSnapshot;
  pdfStats: PdfAuditStats;
  perDocumentResults: PerDocumentExtractionResult[];
}> {
  const fetchPdfs = options?.fetchPdfs ?? false;
  const pdfLimit = options?.pdfLimit ?? 40;
  const maxTotalPages = options?.maxTotalPages ?? 120;
  const respectCompliance = options?.respectComplianceRegistry ?? true;
  const before = await measureRecruitmentFieldCoverage();

  const rows = await prisma.recruitment.findMany({
    include: {
      authority: true,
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
    pdfsSkippedCompliance: 0,
    pdfsSkippedNonRecruitment: 0,
    pdfsFailed: [],
  };
  const perDocumentResults: PerDocumentExtractionResult[] = [];

  let recoveredCount = 0;

  for (const row of rows) {
    if (row.verificationState === "VERIFIED") continue;

    const authorityCode = (row.authority?.code ?? "OJAS").toUpperCase();
    let pdfText = "";
    let pdfPages: ExtractedPdfPage[] | undefined;
    let evidenceUrl = row.sourceUrl;

    const pdfDoc = row.documents.find(
      (d) => d.kind === "notification" || /\.pdf(\?|$)/i.test(d.url)
    );
    const preClassification = classifyPdfDocument({
      title: row.title,
      url: pdfDoc?.url ?? row.sourceUrl,
      text: row.description,
    });

    if (fetchPdfs && pdfStats.pdfsAttempted < pdfLimit) {
      if (!pdfDoc) {
        perDocumentResults.push({
          recruitmentId: row.id,
          authorityCode,
          title: row.title,
          pdfUrl: null,
          documentCategory: preClassification.category,
          status: "no_pdf",
          pageCount: 0,
          processedPages: 0,
          completed: true,
          method: "none",
          failedPages: [],
          diagnostics: [],
          errorReason: null,
        });
      } else if (!preClassification.isRecruitmentAdvertisement) {
        pdfStats.pdfsSkippedNonRecruitment++;
        perDocumentResults.push({
          recruitmentId: row.id,
          authorityCode,
          title: row.title,
          pdfUrl: pdfDoc.url,
          documentCategory: preClassification.category,
          status: "skipped_non_recruitment",
          pageCount: 0,
          processedPages: 0,
          completed: true,
          method: "none",
          failedPages: [],
          diagnostics: [],
          errorReason: preClassification.reason,
        });
      } else if (
        respectCompliance &&
        !isPdfProcessingAllowed(authorityCode as SourceCode)
      ) {
        pdfStats.pdfsSkippedCompliance++;
        perDocumentResults.push({
          recruitmentId: row.id,
          authorityCode,
          title: row.title,
          pdfUrl: pdfDoc.url,
          documentCategory: preClassification.category,
          status: "skipped_compliance",
          pageCount: 0,
          processedPages: 0,
          completed: true,
          method: "none",
          failedPages: [],
          diagnostics: [],
          errorReason: `PDF processing disabled by Phase 13.6.1 source compliance policy for ${authorityCode}`,
        });
      } else {
        pdfStats.pdfsAttempted++;
        try {
          const dl = await downloadOfficialPdfSafely(pdfDoc.url, {
            maxBytes: 12 * 1024 * 1024,
            timeoutMs: 25_000,
          });
          if (!dl.ok || !dl.buffer) {
            const reason = dl.error ?? "PDF download returned empty";
            pdfStats.pdfsFailed.push({ url: pdfDoc.url, reason });
            perDocumentResults.push({
              recruitmentId: row.id,
              authorityCode,
              title: row.title,
              pdfUrl: pdfDoc.url,
              documentCategory: preClassification.category,
              status: "download_failed",
              pageCount: 0,
              processedPages: 0,
              completed: false,
              method: "none",
              failedPages: [],
              diagnostics: [],
              errorReason: reason,
            });
          } else {
            pdfStats.pdfsDownloaded++;
            const parsedPdf = await extractAllPdfPagesResumable(dl.buffer, {
              batchPageLimit: 15,
              maxTotalPages,
              ocrBatchSize: 5,
              perPageTimeoutMs: 15_000,
            });
            const postClassification = classifyPdfDocument({
              title: row.title,
              url: pdfDoc.url,
              text: parsedPdf.text,
            });
            if (!parsedPdf.isScannedOrEmpty && parsedPdf.text.length >= 40) {
              pdfText = parsedPdf.text;
              pdfPages = parsedPdf.pages;
              pdfStats.pdfsExtractedText++;
              evidenceUrl = pdfDoc.url;
              perDocumentResults.push({
                recruitmentId: row.id,
                authorityCode,
                title: row.title,
                pdfUrl: pdfDoc.url,
                documentCategory: postClassification.category,
                status: "extracted",
                pageCount: parsedPdf.pageCount,
                processedPages: parsedPdf.processedPages,
                completed: parsedPdf.completed,
                method: parsedPdf.method,
                failedPages: parsedPdf.failedPages,
                diagnostics: parsedPdf.diagnostics.filter((d) => d.status !== "ok"),
                errorReason: parsedPdf.topLevelError,
              });
            } else {
              pdfStats.pdfsScannedOrEmpty++;
              perDocumentResults.push({
                recruitmentId: row.id,
                authorityCode,
                title: row.title,
                pdfUrl: pdfDoc.url,
                documentCategory: postClassification.category,
                status: "scanned_or_empty",
                pageCount: parsedPdf.pageCount,
                processedPages: parsedPdf.processedPages,
                completed: parsedPdf.completed,
                method: parsedPdf.method,
                failedPages: parsedPdf.failedPages,
                diagnostics: parsedPdf.diagnostics.filter((d) => d.status !== "ok"),
                errorReason:
                  parsedPdf.topLevelError ??
                  (parsedPdf.ocrAvailable
                    ? "No extractable text after OCR"
                    : "OCR binaries unavailable"),
              });
            }
          }
        } catch (err) {
          const reason = sanitizeOcrErrorReason(err);
          pdfStats.pdfsFailed.push({ url: pdfDoc.url, reason });
          perDocumentResults.push({
            recruitmentId: row.id,
            authorityCode,
            title: row.title,
            pdfUrl: pdfDoc.url,
            documentCategory: preClassification.category,
            status: "download_failed",
            pageCount: 0,
            processedPages: 0,
            completed: false,
            method: "none",
            failedPages: [],
            diagnostics: [],
            errorReason: reason,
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
  return {
    scanned: rows.length,
    recoveredCount,
    before,
    after,
    pdfStats,
    perDocumentResults,
  };
}
