export type RecruitmentStatus =
  | "open"
  | "closing_soon"
  | "upcoming"
  | "closed"
  | "postponed"
  | "cancelled";

export type EligibilityState =
  | "eligible"
  | "not_eligible"
  | "needs_verification";

export type DataTrustStatus =
  | "verified"
  | "extracted"
  | "pending_review"
  | "mismatch";
