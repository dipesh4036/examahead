export type ApplicationStage =
  | "interested"
  | "applied"
  | "fee_paid"
  | "admit_card_available"
  | "exam_upcoming"
  | "exam_completed"
  | "awaiting_result"
  | "doc_verification"
  | "selected"
  | "not_selected"
  | "withdrawn";

export interface ApplicationHistoryEntry {
  id: string;
  stage: ApplicationStage;
  dateIso: string;
  note: string;
}

export interface PersonalApplication {
  id: string;
  recruitmentId: string;
  recruitmentSlug: string;
  title: string;
  titleGu: string;
  authorityShort: "GPSC" | "GSSSB" | "GPSSB" | "GHC" | "GPRB";
  adNumber: string;
  stage: ApplicationStage;
  appliedDateIso: string | null;
  notes: string;
  history: ApplicationHistoryEntry[];
}

export type NotificationCategory =
  | "new_eligible"
  | "app_deadline"
  | "fee_deadline"
  | "exam_schedule"
  | "admit_card"
  | "result"
  | "corrigendum"
  | "exam_postponed"
  | "doc_verification";

export interface WorkspaceNotification {
  id: string;
  category: NotificationCategory;
  title: string;
  titleGu: string;
  timeAgo: string;
  unread: boolean;
  recruitmentSlug?: string;
}

export interface NotificationPreferences {
  appDeadlines: boolean;
  feeDeadlines: boolean;
  admitCards: boolean;
  results: boolean;
  corrigenda: boolean;
  examSchedules: boolean;
}

export interface QualificationEntry {
  id: string;
  level: string;
  degree: string;
  specialization: string;
  passingYear: string;
}

export interface AspirantProfile {
  name: string;
  dob: string;
  gender: "male" | "female" | "other" | "prefer_not_to_say";
  category: "General" | "EWS" | "SEBC" | "SC" | "ST" | "";
  gujaratDomicile: boolean | null;
  qualifications: QualificationEntry[];
  certifications: string;
  workExperience: string;
  computerQualification: string;
  languages: string;
  preferredExams: string;
  preferredAuthorities: string;
  preferredJobClasses: string;
  preferredLocations: string;
}

export type DocumentChecklistStatus = "ready" | "needs_renewal" | "missing";

export interface ChecklistDocumentItem {
  id: string;
  category:
    | "Educational"
    | "Category"
    | "EWS"
    | "Non-Creamy Layer"
    | "Experience"
    | "Recruitment-Specific";
  title: string;
  titleGu: string;
  status: DocumentChecklistStatus;
  expiryDateIso: string | null;
  note: string;
}

export interface DashboardPreferences {
  defaultJobView: "list" | "grid";
  showHeritageMotif: boolean;
  compactTables: boolean;
}
