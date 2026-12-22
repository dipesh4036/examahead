export type CompliancePermission =
  | "ALLOWED"
  | "RESTRICTED"
  | "PERMISSION_REQUIRED"
  | "UNVERIFIED";

export type AdminSourceCode =
  | "OJAS"
  | "GPSC"
  | "GPSC_OJAS"
  | "GSSSB"
  | "GPSSB"
  | "GHC"
  | "GPRB"
  | "SEB"
  | "GSRTC"
  | "MUNICIPAL";

export interface MaterialsFeatureFlags {
  enabled: boolean;
  uploadsEnabled: boolean;
  downloadsEnabled: boolean;
}

export interface AdminDashboardCounts {
  totalRecruitments: number;
  activeRecruitments: number;
  pendingReviewCount: number;
  failedExtractionCount: number;
  openIssuesCount: number;
  duplicateGroupCount: number;
}

export interface FieldCompletenessMetric {
  key:
    | "vacancies"
    | "education"
    | "salary"
    | "fees"
    | "appStart"
    | "appClose"
    | "examDate";
  labelEn: string;
  labelGu: string;
  count: number;
  total: number;
  percentage: number;
}

export interface AdminSourceRow {
  code: AdminSourceCode;
  name: string;
  officialDomain: string;
  policyUrl: string | null;
  baseUrl: string;
  priority: number;
  enabled: boolean;
  automatedAccessPermission: CompliancePermission;
  reproductionPermission: CompliancePermission;
  pdfProcessingPermission: CompliancePermission;
  hyperlinkingPermission: CompliancePermission;
  lastStatus: string;
  lastSuccessAt: string | null;
  consecutiveFailures: number;
  evidenceAndRestrictions: string;
}

export interface AdminScrapeRunRow {
  id: string;
  sourceCode: string;
  sourceName: string;
  startedAt: string;
  finishedAt: string | null;
  status: string;
  recordsDiscovered: number;
  recordsPublished: number;
  errorSummary: string | null;
}

export interface AdminRecruitmentRow {
  id: string;
  slug: string;
  adNumber: string;
  title: string;
  titleGu: string | null;
  department: string;
  status: string | null;
  verificationState: string;
  sourceUrl: string;
  pdfPageEvidence: string | null;
  updatedAt: string;
  authority: {
    code: string;
    name: string;
    nameGu: string | null;
  };
  importantDates: Array<{
    kind: string;
    dateLabel: string | null;
    dateIso: string | null;
    certainty: string;
  }>;
  vacancy: {
    total: number;
  } | null;
  eligibilityRule: {
    educationSummary: string | null;
    minAge: number | null;
    maxAgeGeneral: number | null;
  } | null;
  salary: {
    displayLabel: string;
  } | null;
  fieldEvidenceJson: Record<string, unknown> | null;
}

export interface AdminFailedExtractionRow {
  id: string;
  model: string;
  schemaVersion: string;
  status: string;
  attempts: number;
  errorMessage: string | null;
  confidenceNote: string | null;
  createdAt: string;
  sourceDocumentUrl: string;
  recruitmentId: string | null;
  recruitmentSlug: string | null;
  recruitmentTitle: string | null;
}

export interface AdminVerificationIssueRow {
  id: string;
  recruitmentId: string | null;
  recruitmentSlug: string | null;
  recruitmentTitle: string;
  authorityCode: string;
  field: string;
  severity: string;
  message: string;
  resolved: boolean;
  createdAt: string;
}

export interface AdminNotificationSummary {
  pending: number;
  sent: number;
  failed: number;
  suppressed: number;
  activeSubscriptionCount: number;
}

export interface AdminDashboardSnapshot {
  dbConfigured: boolean;
  generatedAt: string;
  counts: AdminDashboardCounts;
  fieldCompleteness: {
    vacancies: FieldCompletenessMetric;
    education: FieldCompletenessMetric;
    salary: FieldCompletenessMetric;
    fees: FieldCompletenessMetric;
    appStart: FieldCompletenessMetric;
    appClose: FieldCompletenessMetric;
    examDate: FieldCompletenessMetric;
  };
  sources: AdminSourceRow[];
  recentRuns: AdminScrapeRunRow[];
  recruitments: AdminRecruitmentRow[];
  failedExtractions: AdminFailedExtractionRow[];
  issues: AdminVerificationIssueRow[];
  notificationSummary: AdminNotificationSummary;
}
