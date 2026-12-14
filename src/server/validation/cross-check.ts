import type { RecordVerificationState } from "@prisma/client";
import type { GeminiExtractionOutput } from "@/server/extraction/schema";

export interface ValidationIssueDraft {
  field: string;
  severity: "warning" | "error";
  message: string;
}

export interface FieldEvidenceEntry {
  field: string;
  value: string | number | null;
  sourceDocUrl: string | null;
  pdfPage: string | null;
  status: "verified" | "extracted" | "needs_review";
}

export interface RecordValidationResult {
  verificationState: RecordVerificationState;
  issues: ValidationIssueDraft[];
  fieldEvidence: FieldEvidenceEntry[];
}

function isValidCalendarDate(iso: string | null | undefined): boolean {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

/**
 * Cross-checks extracted PDF data against official HTML listing metadata.
 * Never automatically marks an entire AI-extracted recruitment as VERIFIED purely
 * because Gemini returned valid JSON: corroborated HTML+PDF fields are marked "verified"
 * in fieldEvidence, while uncorroborated AI-extracted fields remain "extracted" / "needs_review"
 * and record-level state stays NEEDS_REVIEW until human or multi-source verification.
 */
export function validateExtractedRecruitment(
  extracted: GeminiExtractionOutput,
  htmlDeadlineIso: string | null,
  sourceDocUrl: string | null = null,
): RecordValidationResult {
  const issues: ValidationIssueDraft[] = [];

  if (!extracted.adNumber || extracted.adNumber.trim().length < 2) {
    issues.push({
      field: "adNumber",
      severity: "warning",
      message: "Advertisement number missing from extraction.",
    });
  }

  if (!extracted.pdfPageEvidence || extracted.pdfPageEvidence.trim().length === 0) {
    issues.push({
      field: "pdfPageEvidence",
      severity: "warning",
      message: "Missing PDF page citation.",
    });
  }

  if (!extracted.qualificationSummary) {
    issues.push({
      field: "qualificationSummary",
      severity: "warning",
      message: "Educational qualification summary missing from extraction.",
    });
  }

  if (
    extracted.minAge !== null &&
    extracted.maxAgeGeneral !== null &&
    extracted.minAge > extracted.maxAgeGeneral
  ) {
    issues.push({
      field: "ageRange",
      severity: "error",
      message: `Minimum age (${extracted.minAge}) exceeds maximum age (${extracted.maxAgeGeneral}).`,
    });
  }

  if (
    extracted.ageCutoffDateIso &&
    !isValidCalendarDate(extracted.ageCutoffDateIso)
  ) {
    issues.push({
      field: "ageCutoffDateIso",
      severity: "error",
      message: `Invalid age cutoff date: ${extracted.ageCutoffDateIso}`,
    });
  }

  if (
    extracted.applicationStartIso &&
    !isValidCalendarDate(extracted.applicationStartIso)
  ) {
    issues.push({
      field: "applicationStartIso",
      severity: "error",
      message: `Invalid application start date: ${extracted.applicationStartIso}`,
    });
  }

  if (
    extracted.applicationDeadlineIso &&
    !isValidCalendarDate(extracted.applicationDeadlineIso)
  ) {
    issues.push({
      field: "applicationDeadlineIso",
      severity: "error",
      message: `Invalid application deadline date: ${extracted.applicationDeadlineIso}`,
    });
  }

  if (
    extracted.applicationStartIso &&
    extracted.applicationDeadlineIso &&
    extracted.applicationStartIso > extracted.applicationDeadlineIso
  ) {
    issues.push({
      field: "applicationDeadlineIso",
      severity: "error",
      message: "Application start date is after application deadline.",
    });
  }

  if (!extracted.applicationDeadlineIso && !htmlDeadlineIso) {
    issues.push({
      field: "applicationDeadlineIso",
      severity: "warning",
      message: "Application deadline not confirmed from PDF or official HTML listing.",
    });
  }

  const deadlineCorroborated = Boolean(
    htmlDeadlineIso &&
      extracted.applicationDeadlineIso &&
      htmlDeadlineIso === extracted.applicationDeadlineIso,
  );

  if (
    htmlDeadlineIso &&
    extracted.applicationDeadlineIso &&
    htmlDeadlineIso !== extracted.applicationDeadlineIso
  ) {
    issues.push({
      field: "applicationDeadlineIso",
      severity: "error",
      message: `HTML listing deadline (${htmlDeadlineIso}) disagrees with PDF extraction (${extracted.applicationDeadlineIso}).`,
    });
  }

  if (extracted.uncertainFields.length > 0) {
    issues.push({
      field: extracted.uncertainFields.join(","),
      severity: "warning",
      message: `Extraction flagged uncertain fields: ${extracted.uncertainFields.join(", ")}`,
    });
  }

  const uncertainSet = new Set(extracted.uncertainFields);
  const page = extracted.pdfPageEvidence ?? null;
  const fieldEvidence: FieldEvidenceEntry[] = [
    {
      field: "adNumber",
      value: extracted.adNumber,
      sourceDocUrl,
      pdfPage: page,
      status: extracted.adNumber && !uncertainSet.has("adNumber") ? "extracted" : "needs_review",
    },
    {
      field: "applicationDeadlineIso",
      value: extracted.applicationDeadlineIso,
      sourceDocUrl,
      pdfPage: page,
      status: deadlineCorroborated
        ? "verified"
        : extracted.applicationDeadlineIso && !uncertainSet.has("applicationDeadlineIso")
          ? "extracted"
          : "needs_review",
    },
    {
      field: "ageCutoffDateIso",
      value: extracted.ageCutoffDateIso ?? null,
      sourceDocUrl,
      pdfPage: page,
      status:
        extracted.ageCutoffDateIso && !uncertainSet.has("ageCutoffDateIso")
          ? "extracted"
          : "needs_review",
    },
    {
      field: "vacanciesTotal",
      value: extracted.vacanciesTotal,
      sourceDocUrl,
      pdfPage: page,
      status:
        extracted.vacanciesTotal !== null && !uncertainSet.has("vacanciesTotal")
          ? "extracted"
          : "needs_review",
    },
    {
      field: "qualificationSummary",
      value: extracted.qualificationSummary,
      sourceDocUrl,
      pdfPage: page,
      status:
        extracted.qualificationSummary && !uncertainSet.has("qualificationSummary")
          ? "extracted"
          : "needs_review",
    },
    {
      field: "salaryDisplay",
      value: extracted.salaryDisplay,
      sourceDocUrl,
      pdfPage: page,
      status:
        extracted.salaryDisplay && !uncertainSet.has("salaryDisplay")
          ? "extracted"
          : "needs_review",
    },
    {
      field: "generalFee",
      value: extracted.generalFee,
      sourceDocUrl,
      pdfPage: page,
      status:
        extracted.generalFee && !uncertainSet.has("generalFee")
          ? "extracted"
          : "needs_review",
    },
  ];

  // Record-level AI extraction always stays NEEDS_REVIEW until admin/multi-source verification
  return {
    verificationState: "NEEDS_REVIEW",
    issues,
    fieldEvidence,
  };
}
