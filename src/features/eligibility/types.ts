import type { EligibilityState } from "@/components/shared/status-badges";

export type QualificationLevel = "10th" | "12th" | "graduate" | "postgraduate";
export type ReservationCategory = "General" | "EWS" | "SEBC" | "SC" | "ST";

export interface CandidateEligibilityInput {
  dateOfBirthIso: string | null;
  highestQualification: QualificationLevel | null;
  specializations: string[];
  reservationCategory: ReservationCategory | null;
  experienceYears: number | null;
  gujaratDomicile: boolean | null;
  certifications: string[];
}

export interface RecruitmentEligibilityRules {
  cutoffDateIso: string | null;
  minAge: number | null;
  maxAgeGeneral: number | null;
  reservedAgeRelaxationYears: number;
  requiredQualification: QualificationLevel | null;
  requiredSpecializations?: string[];
  allowedCategories?: ReservationCategory[];
  minExperienceYears: number | null;
  domicileRequired: boolean;
  requiredCertifications: string[];
}

export interface EligibilityCriterionResult {
  criterion: string;
  status: EligibilityState;
  reason: string;
}

export interface EligibilityEvaluationResult {
  overallStatus: EligibilityState;
  checks: EligibilityCriterionResult[];
}
