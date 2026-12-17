export type MaterialCategoryDto =
  | "NOTES"
  | "SYLLABUS_GUIDE"
  | "SOLVED_PAPER"
  | "FORMULA_SHEET"
  | "CURRENT_AFFAIRS"
  | "OTHER";

export type MaterialLanguageDto = "EN" | "GU" | "BILINGUAL";

export type MaterialStatusDto =
  | "RESERVED"
  | "QUARANTINED"
  | "PENDING_REVIEW"
  | "APPROVED"
  | "REJECTED"
  | "HIDDEN"
  | "EXPIRED"
  | "DELETE_PENDING"
  | "PURGED";

export type MaterialScanVerdictDto =
  | "NOT_SCANNED"
  | "CLEAN"
  | "INFECTED"
  | "SCAN_FAILED";

export type MaterialRetentionStateDto =
  | "ACTIVE"
  | "REVIEW_REQUIRED"
  | "EXPIRY_PENDING"
  | "EXPIRED";

/**
 * Public student-facing material DTO.
 * Never includes uploaderId, email, original filename, storageKey, sha256, or moderation notes.
 */
export interface PublicMaterialDto {
  id: string;
  examId: string;
  examTitle: string;
  stageId: string | null;
  stageName: string | null;
  title: string;
  description: string | null;
  category: MaterialCategoryDto;
  language: MaterialLanguageDto;
  byteSize: number;
  authorLabel: "Anonymous";
  sharedAtIso: string;
  accessExpiresAtIso: string | null;
}

export interface OwnerMaterialDto {
  id: string;
  examId: string;
  examTitle: string;
  stageId: string | null;
  title: string;
  category: MaterialCategoryDto;
  language: MaterialLanguageDto;
  byteSize: number;
  status: MaterialStatusDto;
  scanVerdict: MaterialScanVerdictDto;
  moderationReasonCode: string | null;
  createdAtIso: string;
  accessExpiresAtIso: string | null;
}

export interface AdminMaterialDto {
  id: string;
  examId: string;
  examTitle: string;
  stageId: string | null;
  title: string;
  category: MaterialCategoryDto;
  language: MaterialLanguageDto;
  byteSize: number;
  status: MaterialStatusDto;
  scanVerdict: MaterialScanVerdictDto;
  retentionState: MaterialRetentionStateDto;
  moderationReasonCode: string | null;
  createdAtIso: string;
  accessExpiresAtIso: string | null;
  retentionDeadlineAtIso: string;
  reportCount: number;
}
