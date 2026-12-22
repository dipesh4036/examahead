import type { ProfileUpdatePayload } from "@/features/onboarding/schema";
import type { EligibilityEvaluationResult } from "@/features/eligibility/types";

export type ProfileRecord = {
  id: string;
  userId: string;
  fullName: string;
  dateOfBirth: string | null;
  gender: string | null;
  reservationCategory: string;
  gujaratDomicile: boolean;
  computerQualification: string | null;
  languages: string | null;
  educations: Array<{
    id: string;
    level: string;
    degree: string;
    specialization: string | null;
    passingYear: number | null;
  }>;
  workExperiences: Array<{
    id: string;
    role: string;
    organization: string | null;
    years: number | null;
    isCurrent: boolean;
  }>;
  certifications: Array<{
    id: string;
    name: string;
    issuer: string | null;
    year: number | null;
  }>;
  user: {
    id: string;
    name: string | null;
    email: string | null;
    image: string | null;
    onboardingCompleted: boolean;
    preferences: {
      preferredAuthorities: string[];
      examCategories: string[];
      jobClasses: string[];
      preferredLocations: string[];
    } | null;
  };
};

export type NotificationPrefs = {
  appDeadlines: boolean;
  feeDeadlines: boolean;
  admitCards: boolean;
  results: boolean;
  corrigenda: boolean;
  examSchedules: boolean;
};

export type EligibilitySummary = {
  recruitmentId: string;
  slug: string;
  title: string;
  authority: string;
  status: string | null;
  evaluation: EligibilityEvaluationResult | null;
  missingProfileFields: string[];
};

export type ProfilePageData = {
  profile: ProfileRecord | null;
  email: string | null;
  name: string | null;
  eligibility: EligibilitySummary[];
  eligibilityCheckedAtIso: string;
};

export type ProfileSavePayload = ProfileUpdatePayload;
