import { describe, expect, it } from "bun:test";
import { evaluateCandidateEligibility } from "@/features/eligibility/engine";
import { onboardingSchema } from "@/features/onboarding/schema";
import { getAdminEmails } from "@/lib/env";

describe("Eligibility engine & auth/validation unit checks", () => {
  it("returns eligible when all mandatory criteria are met", () => {
    const res = evaluateCandidateEligibility(
      {
        dateOfBirthIso: "2000-05-15",
        reservationCategory: "General",
        gujaratDomicile: true,
        highestQualification: "graduate",
        specializations: ["Computer Science"],
        experienceYears: 1,
        certifications: ["CCC"],
      },
      {
        cutoffDateIso: "2026-12-15",
        minAge: 20,
        maxAgeGeneral: 35,
        reservedAgeRelaxationYears: 5,
        requiredQualification: "graduate",
        requiredSpecializations: [],
        minExperienceYears: null,
        domicileRequired: true,
        requiredCertifications: ["CCC"],
      }
    );
    expect(res.overallStatus).toBe("eligible");
    expect(res.checks.every((c) => c.status === "eligible")).toBe(true);
  });

  it("returns not_eligible when age exceeds maximum limit", () => {
    const res = evaluateCandidateEligibility(
      {
        dateOfBirthIso: "1985-01-01",
        reservationCategory: "General",
        gujaratDomicile: true,
        highestQualification: "graduate",
        specializations: [],
        experienceYears: 0,
        certifications: [],
      },
      {
        cutoffDateIso: "2026-12-15",
        minAge: 20,
        maxAgeGeneral: 35,
        reservedAgeRelaxationYears: 5,
        requiredQualification: "graduate",
        requiredSpecializations: [],
        minExperienceYears: null,
        domicileRequired: true,
        requiredCertifications: [],
      }
    );
    expect(res.overallStatus).toBe("not_eligible");
  });

  it("returns needs_verification when candidate DOB is missing", () => {
    const res = evaluateCandidateEligibility(
      {
        dateOfBirthIso: null,
        reservationCategory: "SEBC",
        gujaratDomicile: true,
        highestQualification: "graduate",
        specializations: [],
        experienceYears: null,
        certifications: [],
      },
      {
        cutoffDateIso: "2026-12-15",
        minAge: 20,
        maxAgeGeneral: 35,
        reservedAgeRelaxationYears: 5,
        requiredQualification: "graduate",
        requiredSpecializations: [],
        minExperienceYears: null,
        domicileRequired: true,
        requiredCertifications: [],
      }
    );
    expect(res.overallStatus).toBe("needs_verification");
  });

  it("parses ADMIN_EMAILS case-insensitively", () => {
    const prev = process.env.ADMIN_EMAILS;
    process.env.ADMIN_EMAILS = "Admin@Example.com, second@examahead.in ";
    expect(getAdminEmails()).toEqual([
      "admin@example.com",
      "second@examahead.in",
    ]);
    process.env.ADMIN_EMAILS = prev;
  });

  it("rejects onboarding submission without privacy consent", () => {
    const parsed = onboardingSchema.safeParse({
      fullName: "Dipesh Parmar",
      reservationCategory: "General",
      gujaratDomicile: true,
      highestQualification: "graduate",
      degree: "B.E. Computer",
      preferredAuthorities: ["GPSC"],
      privacyConsent: false,
    });
    expect(parsed.success).toBe(false);
  });
});
