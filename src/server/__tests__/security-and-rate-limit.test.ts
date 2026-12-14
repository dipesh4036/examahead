import { describe, expect, it } from "bun:test";
import { checkRateLimit } from "@/lib/rate-limit";
import { PRIORITY_1_ADAPTERS } from "@/server/sources/adapters";
import { isAllowedOfficialUrl } from "@/server/sources/http-client";
import { validateExtractedRecruitment } from "@/server/validation/cross-check";

describe("Phase 10 security, SSRF, rate-limit & adapter tests", () => {
  it("allows HTTPS official Gujarat/government domains and blocks SSRF targets", () => {
    expect(isAllowedOfficialUrl("https://gpsc.gujarat.gov.in/Documents/test.pdf")).toBe(true);
    expect(isAllowedOfficialUrl("https://ojas.gujarat.gov.in/AdvtDetailFiles/1.pdf")).toBe(true);
    expect(isAllowedOfficialUrl("https://gpssb.gujarat.gov.in/writereaddata/a.pdf")).toBe(true);
    expect(isAllowedOfficialUrl("http://gpsc.gujarat.gov.in/test.pdf")).toBe(false);
    expect(isAllowedOfficialUrl("http://169.254.169.254/latest/meta-data/")).toBe(false);
    expect(isAllowedOfficialUrl("https://127.0.0.1/admin")).toBe(false);
    expect(isAllowedOfficialUrl("https://evil-domain.example/payload.pdf")).toBe(false);
  });

  it("enforces sliding-window rate limits per key", () => {
    const key = `test-rl-${Date.now()}`;
    expect(checkRateLimit(key, 2).allowed).toBe(true);
    expect(checkRateLimit(key, 2).allowed).toBe(true);
    expect(checkRateLimit(key, 2).allowed).toBe(false);
  });

  it("registers all 5 Priority 1 Gujarat source adapters", () => {
    const codes = PRIORITY_1_ADAPTERS.map((a) => a.code);
    expect(codes).toEqual(["OJAS", "GPSC", "GPSC_OJAS", "GSSSB", "GPSSB"]);
    expect(PRIORITY_1_ADAPTERS.every((a) => a.priority === 1)).toBe(true);
  });

  it("marks corroborated deadline verified in fieldEvidence while keeping record NEEDS_REVIEW", () => {
    const res = validateExtractedRecruitment(
      {
        adNumber: "66/2026-27",
        title: "Superintending Engineer (Civil), Class-1",
        qualificationSummary: "BE/B.Tech Civil",
        minAge: 21,
        maxAgeGeneral: 45,
        ageCutoffDateIso: "2026-12-15",
        reservationNote: null,
        vacanciesTotal: 1,
        salaryDisplay: "Pay Matrix Level-12",
        generalFee: "100",
        reservedFee: null,
        applicationStartIso: "2026-12-01",
        applicationDeadlineIso: "2026-12-15",
        feeDeadlineIso: null,
        examDateIso: null,
        selectionStages: ["Written", "Interview"],
        syllabusTopics: [],
        pdfPageEvidence: "Page 1, 3, 5",
        uncertainFields: [],
      },
      "2026-12-15"
    );
    expect(res.verificationState).toBe("NEEDS_REVIEW");
    expect(res.issues).toHaveLength(0);
    expect(
      res.fieldEvidence.find((f) => f.field === "applicationDeadlineIso")?.status
    ).toBe("verified");
  });
});
