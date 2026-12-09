import type { VerificationStatus } from "@/features/jobs/types";

export type UpdateCategorySlug =
  | "new-recruitment"
  | "admit-cards"
  | "results"
  | "answer-keys"
  | "corrigendum"
  | "exam-schedule"
  | "document-verification";

export interface CorrigendumDiff {
  field: string;
  fieldGu: string;
  oldValue: string | null;
  newValue: string | null;
}

export interface RecruitmentUpdate {
  id: string;
  slug: string;
  category: UpdateCategorySlug;
  typeLabel: string;
  typeLabelGu: string;
  title: string;
  titleGu: string;
  shortDescription: string;
  shortDescriptionGu: string;
  fullDetails: string;
  fullDetailsGu: string;
  authorityShort: "GPSC" | "GSSSB" | "GPSSB" | "GHC" | "GPRB";
  authorityFull: string;
  adNumber: string;
  recruitmentId: string;
  recruitmentSlug: string;
  recruitmentTitle: string;
  publishedIso: string;
  publishedLabel: string;
  officialPdfUrl: string;
  sourceUrl: string;
  pdfPageRef: string | null;
  verificationStatus: VerificationStatus;
  corrigendumChanges?: CorrigendumDiff[];
}
