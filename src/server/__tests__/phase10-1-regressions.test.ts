import { describe, expect, it } from "bun:test";
import { evaluateCandidateEligibility } from "@/features/eligibility/engine";
import { enforceSameOrigin, sanitizeCallbackUrl } from "@/lib/security";
import {
  deduplicateDiscoveredItems,
  normalizeAdNumber,
} from "@/server/ingestion/pipeline";
import { isAllowedOfficialUrl } from "@/server/sources/http-client";
import { validateExtractedRecruitment } from "@/server/validation/cross-check";

describe("Phase 10.1 P0 regressions", () => {
  it("sanitizes callback URLs strictly and rejects backslashes/external redirects", () => {
    expect(sanitizeCallbackUrl("/jobs?q=clerk#top")).toBe("/jobs?q=clerk#top");
    expect(sanitizeCallbackUrl("https://evil.com/phish")).toBe("/dashboard");
    expect(sanitizeCallbackUrl("//evil.com/phish")).toBe("/dashboard");
    expect(sanitizeCallbackUrl("/\\evil.com")).toBe("/dashboard");
    expect(sanitizeCallbackUrl("/%5cevil.com")).toBe("/dashboard");
    expect(sanitizeCallbackUrl("/dashboard\nSet-Cookie:x=1")).toBe("/dashboard");
  });

  it("enforces same-origin CSRF checks on mutations", () => {
    const validReq = new Request("https://examahead.in/api/profile", {
      method: "PATCH",
      headers: {
        host: "examahead.in",
        origin: "https://examahead.in",
      },
    });
    expect(enforceSameOrigin(validReq)).toBe(true);

    const evilReq = new Request("https://examahead.in/api/profile", {
      method: "PATCH",
      headers: {
        host: "examahead.in",
        origin: "https://attacker.example",
      },
    });
    expect(enforceSameOrigin(evilReq)).toBe(false);
  });

  it("blocks private/internal network targets and credentialed URLs in SSRF guard", () => {
    expect(isAllowedOfficialUrl("https://user:pass@gpsc.gujarat.gov.in/a.pdf")).toBe(false);
    expect(isAllowedOfficialUrl("https://10.0.0.1/internal.pdf")).toBe(false);
    expect(isAllowedOfficialUrl("https://192.168.1.10/router.pdf")).toBe(false);
    expect(isAllowedOfficialUrl("https://[::1]/secret.pdf")).toBe(false);
    expect(isAllowedOfficialUrl("https://metadata.internal/token")).toBe(false);
  });

  it("normalizes cross-portal ad numbers and keeps distinct updates separate", () => {
    expect(normalizeAdNumber("GPSC/202627/66")).toBe("66/2026-27");
    expect(normalizeAdNumber("GSSSB/202627/469")).toBe("469/2026-27");
    expect(normalizeAdNumber("469/202627")).toBe("469/2026-27");
    expect(normalizeAdNumber("03/2026-27")).toBe("3/2026-27");

    const deduped = deduplicateDiscoveredItems([
      {
        sourceCode: "OJAS",
        adNumber: "GSSSB/202627/469",
        title: "Assistant Technical",
        authorityCode: "GSSSB",
        listingUrl: "https://ojas.gujarat.gov.in",
        pdfUrl: null,
        htmlDeadlineText: "2026-12-09",
        kind: "recruitment",
        discoveredAtIso: "2026-12-09T00:00:00Z",
      },
      {
        sourceCode: "GSSSB",
        adNumber: "469/202627",
        title: "Assistant Technical Class-3",
        authorityCode: "GSSSB",
        listingUrl: "https://gsssb.gujarat.gov.in",
        pdfUrl: "https://gsssb.gujarat.gov.in/adv469.pdf",
        htmlDeadlineText: null,
        kind: "recruitment",
        discoveredAtIso: "2026-12-09T00:00:00Z",
      },
      {
        sourceCode: "GPSSB",
        adNumber: "03/2026-27",
        title: "Provisional Answer Key",
        authorityCode: "GPSSB",
        listingUrl: "https://gpssb.gujarat.gov.in",
        pdfUrl: "https://gpssb.gujarat.gov.in/pak.pdf",
        htmlDeadlineText: null,
        kind: "update",
        discoveredAtIso: "2026-12-09T00:00:00Z",
      },
      {
        sourceCode: "GPSSB",
        adNumber: "03/2026-27",
        title: "Response Sheet Notice",
        authorityCode: "GPSSB",
        listingUrl: "https://gpssb.gujarat.gov.in",
        pdfUrl: "https://gpssb.gujarat.gov.in/resp.pdf",
        htmlDeadlineText: null,
        kind: "update",
        discoveredAtIso: "2026-12-09T00:00:00Z",
      },
    ]);
    // 1 merged recruitment + 2 distinct updates = 3
    expect(deduped).toHaveLength(3);
    expect(deduped[0].pdfUrl).toBe("https://gsssb.gujarat.gov.in/adv469.pdf");
    expect(deduped[0].htmlDeadlineText).toBe("2026-12-09");
  });

  it("rejects invalid calendar dates and age inversions in cross-check validation", () => {
    const res = validateExtractedRecruitment(
      {
        adNumber: "66/2026-27",
        title: "Test Post",
        qualificationSummary: "BE Civil",
        minAge: 35,
        maxAgeGeneral: 25,
        ageCutoffDateIso: null,
        reservationNote: null,
        vacanciesTotal: 1,
        salaryDisplay: "Level 12",
        generalFee: "100",
        reservedFee: null,
        applicationStartIso: "2026-02-30",
        applicationDeadlineIso: "2026-12-15",
        feeDeadlineIso: null,
        examDateIso: null,
        selectionStages: [],
        syllabusTopics: [],
        pdfPageEvidence: "Page 1",
        uncertainFields: [],
      },
      "2026-12-15"
    );
    expect(res.verificationState).toBe("NEEDS_REVIEW");
    expect(res.issues.some((i) => i.field === "ageRange")).toBe(true);
    expect(res.issues.some((i) => i.field === "applicationStartIso")).toBe(true);
  });

  it("enforces category-specific relaxation, maxAgeCap, gender, and null domicile rules", () => {
    const res = evaluateCandidateEligibility(
      {
        dateOfBirthIso: "1980-01-01",
        gender: "male",
        highestQualification: "graduate",
        specializations: [],
        reservationCategory: "SC",
        experienceYears: 0,
        gujaratDomicile: true,
        certifications: [],
      },
      {
        cutoffDateIso: "2026-12-15",
        minAge: 20,
        maxAgeGeneral: 42,
        reservedAgeRelaxationYears: 5,
        categoryRelaxationYears: { SC: 5, EWS: 0 },
        maxAgeCap: 45,
        requiredQualification: "graduate",
        allowedGenders: ["female"],
        minExperienceYears: null,
        domicileRequired: null,
        requiredCertifications: [],
        physicalMedicalReq: "Height 165cm",
      }
    );
    expect(res.overallStatus).toBe("not_eligible");
    expect(res.checks.some((c) => c.criterion === "Gender criterion" && c.status === "not_eligible")).toBe(true);
    expect(res.checks.some((c) => c.criterion === "Gujarat domicile" && c.status === "needs_verification")).toBe(true);
    expect(res.checks.some((c) => c.criterion === "Physical & medical standards" && c.status === "needs_verification")).toBe(true);
  });
});
