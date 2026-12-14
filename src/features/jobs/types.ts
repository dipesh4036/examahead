import type {
  EligibilityState,
  RecruitmentStatus,
} from "@/components/shared/status-badges";

export type JobClass = 1 | 2 | 3 | 4;
export type EmploymentType = "permanent" | "contractual";
export type VerificationStatus = "verified" | "extracted" | "needs_review";
export type DateCertainty = "confirmed" | "tentative" | "unannounced";

export interface EligibilityCheckItem {
  id: string;
  criterion: string;
  criterionGu: string;
  requirement: string;
  requirementGu: string;
  userValue: string | null;
  status: EligibilityState;
  reason: string;
  reasonGu: string;
  pdfPageRef: string | null;
}

export interface EligibilityCriteria {
  overallStatus: EligibilityState;
  educationSummary: string;
  educationSummaryGu: string;
  ageMin: number | null;
  ageMaxGeneral: number | null;
  ageRelaxationNote: string;
  ageRelaxationNoteGu: string;
  experienceRequired: string | null;
  computerLanguageReq: string | null;
  physicalMedicalReq: string | null;
  checks: EligibilityCheckItem[];
}

export interface CategoryVacancies {
  total: number | null;
  general: number | null;
  ews: number | null;
  sebc: number | null;
  sc: number | null;
  st: number | null;
  womenReservationNote: string | null;
  pwdReservationNote: string | null;
  exServicemenNote: string | null;
}

export interface SalaryDetails {
  displayLabel: string;
  monthlyNumericMin: number | null;
  fixedPayPeriod: string | null;
  regularPayScale: string | null;
}

export interface ApplicationFeeDetails {
  generalFee: string;
  reservedFee: string;
  refundPolicy: string;
}

export interface DatedMilestone {
  label: string | null;
  certainty: DateCertainty;
}

export interface ImportantDates {
  applicationStart: DatedMilestone;
  applicationDeadline: DatedMilestone;
  applicationDeadlineIso: string | null;
  daysRemaining: number | null;
  feeDeadline: DatedMilestone;
  admitCardDate: DatedMilestone;
  examDate: DatedMilestone;
  resultDate: DatedMilestone;
}

export interface RecruitmentDocument {
  id: string;
  kind: "notification" | "corrigendum" | "syllabus" | "portal";
  title: string;
  titleGu: string;
  authority: string;
  publishedDate: string | null;
  pageRef: string | null;
  url: string;
  verificationStatus: VerificationStatus;
}

export interface ExamPatternStage {
  stageName: string;
  paperTitle: string;
  totalMarks: number | null;
  duration: string | null;
  negativeMarking: string | null;
}

export interface RecruitmentUpdateItem {
  id: string;
  date: string;
  type: "Notification" | "Corrigendum" | "Admit Card" | "Answer Key" | "Result";
  title: string;
  titleGu: string;
  pdfPageRef: string | null;
}

export interface Recruitment {
  id: string;
  slug: string;
  title: string;
  titleGu: string;
  authority: string;
  authorityShort: "GPSC" | "GSSSB" | "GPSSB" | "GHC" | "GPRB";
  department: string;
  departmentGu: string;
  adNumber: string;
  jobClass: JobClass | null;
  employmentType: EmploymentType | null;
  status: RecruitmentStatus;
  verificationStatus: VerificationStatus;
  sourceUrl: string;
  pdfPageEvidence: string | null;
  publishedIso: string;
  description: string;
  descriptionGu: string;
  qualificationShort: string;
  qualificationShortGu: string;
  qualificationCategory: "12th" | "graduate" | "engineering" | "postgraduate" | null;
  experienceRequiredFlag: boolean;
  vacancies: CategoryVacancies;
  salary: SalaryDetails;
  fees: ApplicationFeeDetails;
  eligibility: EligibilityCriteria;
  dates: ImportantDates;
  selectionStages: string[];
  examPattern: ExamPatternStage[];
  syllabusTopics: string[];
  pyqReference: string | null;
  requiredChecklist: string[];
  documents: RecruitmentDocument[];
  updates: RecruitmentUpdateItem[];
}
