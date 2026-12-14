import type { EligibilityState } from "@/components/shared/status-badges";

export type QualificationLevel = "10th" | "12th" | "graduate" | "postgraduate";
export type ReservationCategory = "General" | "EWS" | "SEBC" | "SC" | "ST";
export type CandidateGender = "male" | "female" | "other" | "prefer_not_to_say";

export interface CandidateEligibilityInput {
  dateOfBirthIso: string | null;
  gender?: CandidateGender | null;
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
  reservedAgeRelaxationYears: number | null;
  categoryRelaxationYears?: Partial<Record<ReservationCategory, number | null>>;
  maxAgeCap?: number | null;
  requiredQualification: QualificationLevel | null;
  requiredSpecializations?: string[];
  allowedCategories?: ReservationCategory[];
  allowedGenders?: ("male" | "female" | "other")[];
  minExperienceYears: number | null;
  domicileRequired: boolean | null;
  requiredCertifications: string[];
  physicalMedicalReq?: string | null;
  languageReq?: string | null;
  /**
   * When false, mandatory rules are unverified (e.g. legacy or uncorroborated AI extraction),
   * so overall eligibility can never be declared "eligible" (returns "needs_verification").
   */
  mandatoryRulesVerified?: boolean;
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
