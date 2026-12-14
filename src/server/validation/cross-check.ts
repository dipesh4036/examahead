import type { RecordVerificationState } from "@prisma/client";
import type { GeminiExtractionOutput } from "@/server/extraction/schema";

export interface ValidationIssueDraft {
  field: string;
  severity: "warning" | "error";
  message: string;
}

export interface RecordValidationResult {
  verificationState: RecordVerificationState;
  issues: ValidationIssueDraft[];
}

function isValidCalendarDate(iso: string | null): boolean {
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
 * Verified status requires field-level evidence, valid calendar/numeric ranges,
 * and cross-source deadline agreement — never merely valid JSON from Gemini.
 */
export function validateExtractedRecruitment(
  extracted: GeminiExtractionOutput,
  htmlDeadlineIso: string | null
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

  // Require both PDF evidence and confirmed non-conflicting deadline for VERIFIED
  const hasAnyIssue = issues.length > 0;
  return {
    verificationState: hasAnyIssue ? "NEEDS_REVIEW" : "VERIFIED",
    issues,
  };
}
