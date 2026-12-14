import { describe, expect, it } from "bun:test";
import {
  extractAspNetPostbackFields,
  hasAntiBotChallenge,
  normalizeGujaratiText,
} from "@/server/sources/http-client";
import { deduplicateDiscoveredItems } from "@/server/ingestion/pipeline";
import { validateExtractedRecruitment } from "@/server/validation/cross-check";
import { computeSha256 } from "@/server/extraction/gemini-extractor";

describe("Phase 09 backend unit checks", () => {
  it("normalizes Gujarati numerals and whitespace", () => {
    expect(normalizeGujaratiText("જાહેરાત ક્રમાંક: ૨૧૨/૨૦૨૬-૨૭   જગ્યાઓ ૧૨૫૦")).toBe(
      "જાહેરાત ક્રમાંક: 212/2026-27 જગ્યાઓ 1250"
    );
  });

  it("detects anti-bot/CAPTCHA challenges without bypassing", () => {
    expect(hasAntiBotChallenge('<div class="cf-turnstile"></div>')).toBe(true);
    expect(hasAntiBotChallenge("<html><body>Normal OJAS page</body></html>")).toBe(
      false
    );
  });

  it("extracts ASP.NET WebForms postback fields", () => {
    const html = `<form><input type="hidden" name="__VIEWSTATE" value="abc123" /><input type="hidden" name="__EVENTVALIDATION" value="xyz" /></form>`;
    expect(extractAspNetPostbackFields(html)).toEqual({
      __VIEWSTATE: "abc123",
      __EVENTVALIDATION: "xyz",
    });
  });

  it("deduplicates discovered items by authority + adNumber", () => {
    const items = deduplicateDiscoveredItems([
      {
        sourceCode: "GSSSB",
        adNumber: "212/2026-27",
        title: "Junior Clerk CCE",
        authorityCode: "GSSSB",
        listingUrl: "https://gsssb.gujarat.gov.in",
        pdfUrl: null,
        htmlDeadlineText: null,
        kind: "recruitment",
        discoveredAtIso: "2026-12-09T00:00:00Z",
      },
      {
        sourceCode: "OJAS",
        adNumber: "212/2026-27",
        title: "Junior Clerk CCE Duplicate",
        authorityCode: "GSSSB",
        listingUrl: "https://ojas.gujarat.gov.in",
        pdfUrl: null,
        htmlDeadlineText: null,
        kind: "recruitment",
        discoveredAtIso: "2026-12-09T00:00:00Z",
      },
    ]);
    expect(items).toHaveLength(1);
  });

  it("validates extracted recruitment and flags deadline mismatches", () => {
    const res = validateExtractedRecruitment(
      {
        adNumber: "212/2026-27",
        title: "Junior Clerk",
        qualificationSummary: "Graduate",
        minAge: 20,
        maxAgeGeneral: 35,
        ageCutoffDateIso: null,
        reservationNote: null,
        vacanciesTotal: 1250,
        salaryDisplay: "₹26,000",
        generalFee: "₹500",
        reservedFee: null,
        applicationStartIso: "2026-11-20",
        applicationDeadlineIso: "2026-12-11",
        feeDeadlineIso: "2026-12-14",
        examDateIso: null,
        selectionStages: [],
        syllabusTopics: [],
        pdfPageEvidence: "Page 1",
        uncertainFields: [],
      },
      "2026-12-15"
    );
    expect(res.verificationState).toBe("NEEDS_REVIEW");
    expect(res.issues.length).toBe(1);
  });

  it("computes deterministic SHA-256 hashes for PDF caching", () => {
    expect(computeSha256("hello")).toBe(computeSha256("hello"));
    expect(computeSha256("hello")).not.toBe(computeSha256("world"));
  });
});
