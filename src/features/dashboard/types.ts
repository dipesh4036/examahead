import type {
  EligibilityState,
  RecruitmentStatus,
} from "@/lib/domain-types";
import type {
  ClosingSoonRecruitment,
  RankedNewRecruitment,
} from "@/features/dashboard/utils/home-feed";

export type FeedStatus = "ready" | "empty" | "error";

export interface DashboardHomeFeeds {
  todayIstIso: string;
  lastCheckedIst: string | null;
  newRecruitments: {
    status: FeedStatus;
    items: RankedNewRecruitment[];
    totalCount: number;
    hasMore: boolean;
  };
  closingSoon: {
    status: FeedStatus;
    items: ClosingSoonRecruitment[];
    totalCount: number;
    hasMore: boolean;
  };
  latestUpdates: {
    status: FeedStatus;
    items: Array<{
      id: string;
      slug: string;
      title: string;
      titleGu: string;
      authority: string;
      relatedExam: string;
      publishedLabel: string;
      adNumber: string;
      typeLabel: string;
      typeLabelGu: string;
      category:
        | "admit_card"
        | "result"
        | "answer_key"
        | "corrigendum"
        | "exam_schedule"
        | "doc_verification";
      officialUrl: string;
    }>;
  };
  upcomingExams: {
    status: FeedStatus;
    items: Array<{
      id: string;
      dateIso: string;
      dateLabel: string;
      dateLabelGu: string;
      title: string;
      titleGu: string;
      authority: string;
      status: "confirmed" | "tentative";
      timeIst?: string;
    }>;
  };
}

export type DashboardLocale = "en" | "gu";

export type DepartmentCode = "ALL" | "GPSC" | "GSSSB" | "GPSSB" | "OTHER";

export interface DeadlineItem {
  id: string;
  slug?: string;
  targetJobId?: string;
  title: string;
  titleGu: string;
  authority: string;
  adNumber: string;
  kind: "application" | "fee" | "exam";
  dueDateIso?: string;
  dueDateLabel: string;
  dueDateLabelGu: string;
  daysRemaining: number;
  urgent: boolean;
  officialUrl?: string;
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
  status?: "confirmed" | "tentative" | "postponed" | "cancelled";
  timeIst?: string;
}

export interface RecruitmentJobItem {
  id: string;
  slug?: string;
  title: string;
  titleGu: string;
  authority: string;
  department: Exclude<DepartmentCode, "ALL">;
  adNumber: string;
  status?: RecruitmentStatus;
  verificationStatus?: "verified" | "needs_review" | "extracted";
  publishedKind?: "official" | "discovered" | "unknown";
  publishedIso?: string | null;
  publishedLabel?: string | null;
  publishedLabelGu?: string | null;
  isNew?: boolean;
  qualification: string | null;
  qualificationGu: string | null;
  vacancies: number | string | null;
  salary: string | null;
  eligibility: EligibilityState;
  eligibilityReason: string;
  eligibilityReasonGu: string;
  lastDate: string | null;
  feeDate: string | null;
  examDate: string | null;
  officialUrl: string;
}

export type UpdateCategory =
  | "all"
  | "new_recruitment"
  | "admit_card"
  | "result"
  | "answer_key"
  | "corrigendum"
  | "exam_schedule"
  | "doc_verification";

export interface UpdateItem {
  id: string;
  slug?: string;
  category: Exclude<UpdateCategory, "all">;
  typeLabel: string;
  typeLabelGu: string;
  title: string;
  titleGu: string;
  authority: string;
  relatedExam: string;
  publishedTime: string;
  adNumber: string;
  officialUrl?: string | null;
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
  slug?: string;
  name: string;
  nameGu: string;
  authority: string;
  nextMilestone: string | null;
  nextMilestoneGu: string | null;
  pyqRange?: string;
  isTracked?: boolean;
}

export interface NotificationEntry {
  id: string;
  title: string;
  titleGu: string;
  timeAgo: string;
  category: string;
  unread: boolean;
}

export type DashboardFeedTab = "latest" | "closing_soon" | "saved";

export interface DashboardListRow {
  id: string;
  slug: string;
  title: string;
  titleGu: string;
  authority: string;
  authorityShort: string;
  adNumber: string;
  vacanciesTotal: number | null;
  publishedKind: "official" | "discovered" | "unknown";
  publishedIsoDay: string | null;
  publishedDayLabel: string;
  publishedMonthLabel: string;
  publishedDisplayEn: string;
  applicationCloseIso: string | null;
  applicationCloseLabel: string | null;
  feeDeadlineLabel: string | null;
  daysRemaining: number | null;
  urgent: boolean;
  sourceUrl: string;
}

export interface DashboardRecruitmentQueryResult {
  status: "ready" | "empty" | "error" | "unauthenticated";
  tab: DashboardFeedTab;
  items: DashboardListRow[];
  hasMore: boolean;
  closingSoonCount: number;
  savedIds: string[];
  todayIstIso: string;
}
