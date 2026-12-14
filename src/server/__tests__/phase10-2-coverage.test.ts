import { describe, expect, it } from "bun:test";
import {
  evaluateCandidateEligibility,
  toCandidateEligibilityInput,
} from "@/features/eligibility/engine";
import {
  enforceSameOrigin,
  readJsonWithLimit,
  sanitizeCallbackUrl,
} from "@/lib/security";
import { validateExtractedRecruitment } from "@/server/validation/cross-check";

describe("Phase 10.2 high-branch-coverage tests", () => {
  it("covers all eligibility engine branches honestly", () => {
    // Missing rules -> needs_verification
    const missingRules = evaluateCandidateEligibility(
      {
        dateOfBirthIso: "invalid-date",
        gender: "prefer_not_to_say",
        highestQualification: null,
        specializations: [],
        reservationCategory: null,
        experienceYears: null,
        gujaratDomicile: null,
        certifications: [],
      },
      {
        cutoffDateIso: null,
        minAge: null,
        maxAgeGeneral: null,
        reservedAgeRelaxationYears: null,
        requiredQualification: null,
        requiredSpecializations: ["Civil"],
        allowedCategories: ["SC", "ST"],
        allowedGenders: ["female"],
        minExperienceYears: 2,
        domicileRequired: true,
        requiredCertifications: ["CCC"],
      },
    );
    expect(missingRules.overallStatus).toBe("needs_verification");

    // Invalid DOB + reserved category with null relaxation + below qual + non-matching spec + low exp + non-domicile
    const invalidDob = evaluateCandidateEligibility(
      {
        dateOfBirthIso: "not-a-date",
        gender: "female",
        highestQualification: "10th",
        specializations: ["Mechanical"],
        reservationCategory: "EWS",
        experienceYears: 1,
        gujaratDomicile: false,
        certifications: ["Tally"],
      },
      {
        cutoffDateIso: "2026-12-15",
        minAge: 20,
        maxAgeGeneral: 35,
        reservedAgeRelaxationYears: null,
        requiredQualification: "graduate",
        requiredSpecializations: ["Civil"],
        allowedCategories: ["General", "EWS"],
        allowedGenders: ["female"],
        minExperienceYears: 2,
        domicileRequired: true,
        requiredCertifications: ["CCC"],
      },
    );
    expect(invalidDob.overallStatus).toBe("not_eligible");

    // Reserved category with categoryRelaxationYears[SEBC] = null -> needs_verification on age
    const unknownCatRelax = evaluateCandidateEligibility(
      {
        dateOfBirthIso: "1990-01-01",
        gender: "female",
        highestQualification: "postgraduate",
        specializations: ["Civil Engineering"],
        reservationCategory: "SEBC",
        experienceYears: 5,
        gujaratDomicile: true,
        certifications: ["CCC"],
      },
      {
        cutoffDateIso: "2026-12-15",
        minAge: 20,
        maxAgeGeneral: 35,
        reservedAgeRelaxationYears: 5,
        categoryRelaxationYears: { SEBC: null },
        requiredQualification: "graduate",
        requiredSpecializations: ["Civil"],
        allowedCategories: ["SEBC"],
        allowedGenders: ["female"],
        minExperienceYears: 2,
        domicileRequired: true,
        requiredCertifications: ["CCC"],
      },
    );
    expect(unknownCatRelax.overallStatus).toBe("needs_verification");

    // Helper mapping with empty/unknown fields
    const emptyInput = toCandidateEligibilityInput({
      dateOfBirth: null,
      gender: "unknown",
      reservationCategory: "INVALID",
      gujaratDomicile: null,
      educations: [],
      workExperiences: [],
      certifications: [],
    });
    expect(emptyInput.gender).toBeNull();
    expect(emptyInput.reservationCategory).toBeNull();
    expect(emptyInput.highestQualification).toBeNull();
  });

  it("covers security utilities: readJsonWithLimit, referer fallback, and sanitizeCallbackUrl", async () => {
    expect(sanitizeCallbackUrl(null)).toBe("/dashboard");
    expect(sanitizeCallbackUrl("   ")).toBe("/dashboard");
    expect(sanitizeCallbackUrl("a".repeat(1200))).toBe("/dashboard");

    const refererReq = new Request("https://examahead.in/api/profile", {
      method: "PATCH",
      headers: {
        host: "examahead.in",
        referer: "https://examahead.in/me/profile",
      },
    });
    expect(enforceSameOrigin(refererReq)).toBe(true);

    const noHostReq = new Request("https://examahead.in/api/profile", {
      method: "PATCH",
    });
    expect(enforceSameOrigin(noHostReq)).toBe(false);

    const tooLargeHeader = new Request("https://examahead.in/api/profile", {
      method: "POST",
      headers: { "content-length": "999999" },
      body: "{}",
    });
    const r1 = await readJsonWithLimit(tooLargeHeader, 1024);
    expect(r1.ok).toBe(false);

    const badJson = new Request("https://examahead.in/api/profile", {
      method: "POST",
      body: "{bad",
    });
    const r2 = await readJsonWithLimit(badJson, 1024);
    expect(r2.ok).toBe(false);

    const goodJson = new Request("https://examahead.in/api/profile", {
      method: "POST",
      body: JSON.stringify({ hello: "world" }),
    });
    const r3 = await readJsonWithLimit(goodJson, 1024);
    expect(r3.ok).toBe(true);
  });

  it("covers cross-check validation branches for invalid deadline, start>deadline, and missing fields", () => {
    const res = validateExtractedRecruitment(
      {
        adNumber: null,
        title: "Test Post",
        qualificationSummary: null,
        minAge: 20,
        maxAgeGeneral: 35,
        ageCutoffDateIso: null,
        reservationNote: null,
        vacanciesTotal: 10,
        salaryDisplay: null,
        generalFee: null,
        reservedFee: null,
        applicationStartIso: "2026-12-20",
        applicationDeadlineIso: "2026-12-10",
        feeDeadlineIso: null,
        examDateIso: null,
        selectionStages: [],
        syllabusTopics: [],
        pdfPageEvidence: null,
        uncertainFields: ["salaryDisplay"],
      },
      null,
    );
    expect(res.verificationState).toBe("NEEDS_REVIEW");
    expect(res.issues.length).toBeGreaterThanOrEqual(4);
  });
});
