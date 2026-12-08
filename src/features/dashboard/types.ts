import type { EligibilityState } from "@/components/shared/status-badges";

export type DashboardLocale = "en" | "gu";

export type DepartmentCode = "ALL" | "GPSC" | "GSSSB" | "GPSSB" | "OTHER";

export interface DeadlineItem {
  id: string;
  title: string;
  titleGu: string;
  authority: string;
  adNumber: string;
  kind: "application" | "fee" | "exam";
  dueDateLabel: string;
  dueDateLabelGu: string;
  daysRemaining: number;
  urgent: boolean;
  targetJobId: string;
}

export interface EligibilitySummaryItem {
  state: EligibilityState;
  label: string;
  labelGu: string;
  count: number;
  note: string;
  noteGu: string;
}

export interface CalendarEventItem {
  id: string;
  /** ISO date string YYYY-MM-DD in Asia/Kolkata */
  dateIso: string;
  title: string;
  titleGu: string;
  authority: string;
  category: "exam" | "application" | "admit_card" | "fee";
  confirmed: boolean;
  timeIst?: string;
}

export interface RecruitmentJobItem {
  id: string;
  title: string;
  titleGu: string;
  authority: string;
  department: Exclude<DepartmentCode, "ALL">;
  adNumber: string;
  qualification: string;
  qualificationGu: string;
  vacancies: string;
  salary: string;
  eligibility: EligibilityState;
  eligibilityReason: string;
  eligibilityReasonGu: string;
  lastDate: string;
  feeDate: string;
  examDate: string;
  officialUrl: string;
}

export type UpdateCategory =
  | "all"
  | "admit_card"
  | "result"
  | "answer_key"
  | "corrigendum";

export interface UpdateItem {
  id: string;
  category: Exclude<UpdateCategory, "all">;
  typeLabel: string;
  typeLabelGu: string;
  title: string;
  titleGu: string;
  authority: string;
  relatedExam: string;
  publishedTime: string;
  adNumber: string;
}

export interface ApplicationStageSummary {
  stage: "applied" | "upcoming_exam" | "completed" | "awaiting_result";
  label: string;
  labelGu: string;
  count: number;
  note: string;
  noteGu: string;
}

export interface FollowedExamItem {
  id: string;
  name: string;
  nameGu: string;
  authority: string;
  nextMilestone: string;
  nextMilestoneGu: string;
  pyqRange: string;
}

export interface NotificationEntry {
  id: string;
  title: string;
  titleGu: string;
  timeAgo: string;
  category: string;
  unread: boolean;
}
