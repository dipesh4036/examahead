import type { VerificationStatus } from "@/features/jobs/types";

export type CalendarEventType =
  | "application_start"
  | "application_close"
  | "fee_deadline"
  | "admit_card"
  | "exam"
  | "doc_verification"
  | "result";

export type CalendarEventStatus =
  | "confirmed"
  | "tentative"
  | "postponed"
  | "cancelled";

export interface ExamCalendarEvent {
  id: string;
  recruitmentId: string;
  recruitmentSlug: string;
  title: string;
  titleGu: string;
  authorityShort: "GPSC" | "GSSSB" | "GPSSB" | "GHC" | "GPRB";
  adNumber: string;
  /** YYYY-MM-DD in Asia/Kolkata */
  dateIso: string;
  /** HH:MM 24h IST */
  startTimeIst: string | null;
  endTimeIst: string | null;
  type: CalendarEventType;
  status: CalendarEventStatus;
  summary: string;
  summaryGu: string;
  officialUrl: string;
  verificationStatus: VerificationStatus;
}
