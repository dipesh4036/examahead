import "server-only";

import type { RecruitmentEligibilityRules } from "@/features/eligibility/types";
import type { ReservationCategory, QualificationLevel } from "@/features/eligibility/types";
import {
  evaluateCandidateEligibility,
  toCandidateEligibilityInput,
} from "@/features/eligibility/engine";
import { getCurrentCandidateProfile } from "@/lib/dal";
import { prisma } from "@/lib/db";
import { isDatabaseConfigured } from "@/lib/env";
import type { EligibilitySummary, ProfilePageData, ProfileRecord } from "@/features/profile/types";

function toRules(row: {
  eligibilityRule: {
    cutoffDateIso: string | null;
    ageCutoffDateIso: string | null;
    minAge: number | null;
    maxAgeGeneral: number | null;
    reservedRelaxation: number | null;
    categoryRelaxationJson: unknown;
    maxAgeCap: number | null;
    allowedGenders: string[];
    requiredLevel: string | null;
    requiredSpecializations: string[];
    minExperienceYears: number | null;
    domicileRequired: boolean | null;
    requiredCertifications: string[];
    physicalMedicalReq: string | null;
    languageReq: string | null;
  } | null;
  verificationState: string;
}): RecruitmentEligibilityRules {
  const er = row.eligibilityRule;
  const requiredQualification = (["10th", "12th", "graduate", "postgraduate"].includes(
    er?.requiredLevel ?? ""
  )
    ? er?.requiredLevel
    : null) as QualificationLevel | null;
  return {
    cutoffDateIso:
      er?.ageCutoffDateIso ??
      (row.verificationState === "VERIFIED" ? er?.cutoffDateIso : null) ??
      null,
    minAge: er?.minAge ?? null,
    maxAgeGeneral: er?.maxAgeGeneral ?? null,
    reservedAgeRelaxationYears: er?.reservedRelaxation ?? null,
    categoryRelaxationYears:
      (er?.categoryRelaxationJson as Partial<Record<ReservationCategory, number | null>> | null) ??
      undefined,
    maxAgeCap: er?.maxAgeCap ?? null,
    allowedGenders: (er?.allowedGenders ?? []).filter((g): g is "male" | "female" | "other" =>
      ["male", "female", "other"].includes(g)
    ),
    requiredQualification,
    requiredSpecializations: er?.requiredSpecializations ?? [],
    minExperienceYears: er?.minExperienceYears ?? null,
    domicileRequired: er?.domicileRequired ?? null,
    requiredCertifications: er?.requiredCertifications ?? [],
    physicalMedicalReq: er?.physicalMedicalReq ?? null,
    languageReq: er?.languageReq ?? null,
    mandatoryRulesVerified: row.verificationState === "VERIFIED",
  };
}

function missingProfileFields(profile: {
  dateOfBirth: string | null;
  reservationCategory: string | null;
  educations: Array<{ level: string }>;
}): string[] {
  const missing: string[] = [];
  if (!profile.dateOfBirth) missing.push("Date of birth");
  if (!profile.educations || profile.educations.length === 0) missing.push("Education");
  if (!profile.reservationCategory) missing.push("Reservation category");
  return missing;
}

export async function getProfilePageData(userId: string): Promise<ProfilePageData> {
  if (!isDatabaseConfigured()) {
    return {
      profile: null,
      email: null,
      name: null,
      eligibility: [],
      eligibilityCheckedAtIso: new Date().toISOString(),
    };
  }

  const [profileRaw, recruitments] = await Promise.all([
    getCurrentCandidateProfile(userId),
    prisma.recruitment.findMany({
      where: {
        verificationState: "VERIFIED",
        eligibilityRule: { isNot: null },
        status: { not: "closed" },
      },
      orderBy: [{ publishedAtIso: "desc" }, { createdAt: "desc" }],
      take: 10,
      select: {
        id: true,
        slug: true,
        title: true,
        status: true,
        verificationState: true,
        authority: { select: { name: true, code: true } },
        eligibilityRule: {
          select: {
            cutoffDateIso: true,
            ageCutoffDateIso: true,
            minAge: true,
            maxAgeGeneral: true,
            reservedRelaxation: true,
            categoryRelaxationJson: true,
            maxAgeCap: true,
            allowedGenders: true,
            requiredLevel: true,
            requiredSpecializations: true,
            minExperienceYears: true,
            domicileRequired: true,
            requiredCertifications: true,
            physicalMedicalReq: true,
            languageReq: true,
          },
        },
      },
    }),
  ]);

  const profile = profileRaw as unknown as ProfileRecord | null;
  const missing = profile
    ? missingProfileFields({
        dateOfBirth: profile.dateOfBirth,
        reservationCategory: profile.reservationCategory,
        educations: profile.educations ?? [],
      })
    : ["Date of birth", "Education", "Reservation category"];

  const candidateInput = profile
    ? toCandidateEligibilityInput({
        dateOfBirth: profile.dateOfBirth,
        gender: profile.gender,
        reservationCategory: profile.reservationCategory,
        gujaratDomicile: profile.gujaratDomicile,
        computerQualification: profile.computerQualification,
        educations: profile.educations,
        workExperiences: profile.workExperiences,
        certifications: profile.certifications,
      })
    : null;

  const eligibility: EligibilitySummary[] = recruitments.map((row) => {
    // If profile is missing key inputs, never show eligible.
    if (!candidateInput || missing.length > 0) {
      return {
        recruitmentId: row.id,
        slug: row.slug,
        title: row.title,
        authority: row.authority?.name ?? row.authority?.code ?? "Authority",
        status: row.status,
        evaluation: {
          overallStatus: "needs_verification",
          checks: [
            {
              criterion: "Profile completeness",
              status: "needs_verification",
              reason: `Add ${missing.join(", ").toLowerCase()} to check eligibility against verified rules.`,
            },
          ],
        },
        missingProfileFields: missing,
      };
    }

    const evaluation = evaluateCandidateEligibility(candidateInput, toRules(row));
    return {
      recruitmentId: row.id,
      slug: row.slug,
      title: row.title,
      authority: row.authority?.name ?? row.authority?.code ?? "Authority",
      status: row.status,
      evaluation,
      missingProfileFields: [],
    };
  });

  return {
    profile,
    email: profile?.user.email ?? null,
    name: profile?.user.name ?? profile?.fullName ?? null,
    eligibility,
    eligibilityCheckedAtIso: new Date().toISOString(),
  };
}
