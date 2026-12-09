import { describe, expect, it } from "bun:test";
import {
  evaluateCandidateEligibility,
  toCandidateEligibilityInput,
} from "@/features/eligibility/engine";
import { geminiExtractionSchema } from "@/server/extraction/schema";

describe("Phase 09.2 profile-to-eligibility & schema tests", () => {
  it("maps CandidateProfile with educations and certifications into eligibility input", () => {
    const input = toCandidateEligibilityInput({
      dateOfBirth: "1999-04-10",
      reservationCategory: "SEBC",
      gujaratDomicile: true,
      computerQualification: "CCC",
      educations: [
        { level: "12th", degree: "HSC", specialization: null },
        { level: "graduate", degree: "B.E. Civil", specialization: "Civil" },
      ],
      workExperiences: [{ years: 2 }],
      certifications: [{ name: "GSET" }],
    });

    expect(input.highestQualification).toBe("graduate");
    expect(input.reservationCategory).toBe("SEBC");
    expect(input.experienceYears).toBe(2);
    expect(input.certifications).toEqual(["GSET", "CCC"]);

    const evalRes = evaluateCandidateEligibility(input, {
      cutoffDateIso: "2026-12-15",
      minAge: 20,
      maxAgeGeneral: 35,
      reservedAgeRelaxationYears: 5,
      requiredQualification: "graduate",
      requiredSpecializations: ["Civil"],
      minExperienceYears: 1,
      domicileRequired: true,
      requiredCertifications: ["CCC"],
    });
    expect(evalRes.overallStatus).toBe("eligible");
  });

  it("preserves null for missing fields in Gemini extraction schema", () => {
    const parsed = geminiExtractionSchema.safeParse({
      adNumber: "66/2026-27",
      title: "Superintending Engineer (Civil), Class-1",
      qualificationSummary: "BE/B.Tech Civil",
      minAge: null,
      maxAgeGeneral: 45,
      reservationNote: null,
      vacanciesTotal: 1,
      salaryDisplay: "Pay Matrix Level-12",
      generalFee: "100",
      applicationStartIso: null,
      applicationDeadlineIso: "2026-12-15",
      feeDeadlineIso: null,
      examDateIso: null,
      selectionStages: [],
      syllabusTopics: [],
      pdfPageEvidence: "Page 1",
      uncertainFields: [],
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.minAge).toBeNull();
      expect(parsed.data.examDateIso).toBeNull();
    }
  });
});
