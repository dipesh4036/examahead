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

/**
 * Cross-checks extracted PDF data against official HTML listing metadata.
 * Verified status requires evidence checks, never merely successful AI extraction.
 */
export function validateExtractedRecruitment(
  extracted: GeminiExtractionOutput,
  htmlDeadlineIso: string | null
): RecordValidationResult {
  const issues: ValidationIssueDraft[] = [];

  if (!extracted.adNumber) {
    issues.push({
      field: "adNumber",
      severity: "warning",
      message: "Advertisement number missing from extraction.",
    });
  }

  if (!extracted.pdfPageEvidence) {
    issues.push({
      field: "pdfPageEvidence",
      severity: "warning",
      message: "Missing PDF page citation.",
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

  const hasError = issues.some((i) => i.severity === "error");
  const hasWarning = issues.length > 0;

  return {
    verificationState: hasError
      ? "NEEDS_REVIEW"
      : hasWarning
        ? "NEEDS_REVIEW"
        : "VERIFIED",
    issues,
  };
}
