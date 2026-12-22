import type { VerificationStatus } from "@/features/jobs/types";

export interface SyllabusTopic {
  id: string;
  title: string;
  titleGu: string;
}

export interface SyllabusSubject {
  id: string;
  name: string;
  nameGu: string;
  marksWeight: number | null;
  topics: SyllabusTopic[];
}

export interface SyllabusStage {
  id: string;
  stageName: string;
  stageNameGu: string;
  totalMarks: number | null;
  duration: string | null;
  negativeMarking: string | null;
  subjects: SyllabusSubject[];
}

export interface ExamSyllabus {
  id: string;
  slug: string;
  recruitmentId: string;
  examTitle: string;
  examTitleGu: string;
  authorityShort: "GPSC" | "GSSSB" | "GPSSB" | "GHC" | "GPRB";
  adNumber: string;
  officialPdfUrl: string;
  lastUpdatedLabel: string;
  verificationStatus: VerificationStatus;
  stages: SyllabusStage[];
}

export interface QuestionPaper {
  id: string;
  recruitmentId: string;
  examName: string;
  examNameGu: string;
  authorityShort: "GPSC" | "GSSSB" | "GPSSB" | "GHC" | "GPRB";
  year: number;
  subject: string;
  stage: string;
  officialPaperUrl: string;
  answerKeyUrl: string | null;
  answerKeyStatus: "Available" | "Not published";
  verificationStatus: VerificationStatus;
}

/**
 * Reusable contract for future Common Syllabus mapping (partial POC — not published for live comparison).
 */
export interface CommonSyllabusMapping {
  topicGroupId: string;
  canonicalTopic: string;
  matchedExamIds: string[];
  pocValidated: boolean;
}

/**
 * Reusable contract for Historical Cut-offs.
 * Preserves null when verified official cut-off marks are unavailable.
 */
export interface HistoricalCutoffRecord {
  year: number;
  stage: string;
  generalMarks: number | null;
  ewsMarks: number | null;
  sebcMarks: number | null;
  scMarks: number | null;
  stMarks: number | null;
  totalMarks: number | null;
  verified: boolean;
  sourceNote: string;
}

export interface ExamHub {
  id: string;
  slug: string;
  recruitmentId: string;
  recruitmentSlug: string;
  syllabusSlug: string;
  title: string;
  titleGu: string;
  authorityShort: "GPSC" | "GSSSB" | "GPSSB" | "GHC" | "GPRB";
  authorityFull: string;
  overview: string;
  overviewGu: string;
  nextExamDateLabel: string | null;
  daysRemaining: number | null;
  nextExamStatus?: "confirmed" | "tentative" | "completed" | "unannounced";
  officialUrl?: string | null;
  stages?: Array<{
    name: string;
    totalMarks: number | null;
    duration: string | null;
    negativeMarking: string | null;
  }>;
  historicalCutoffs: HistoricalCutoffRecord[];
}
