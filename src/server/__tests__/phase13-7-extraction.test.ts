import { describe, expect, it } from "bun:test";
import { extractDeterministicRecruitmentFields } from "@/server/extraction/deterministic-parser";
import { classifyPdfDocument } from "@/server/extraction/pdf-classifier";
import {
  extractTextFromPdfBytes,
  hasCorruptedLegacyGlyphs,
  resolveBinaryPath,
  sanitizeOcrErrorReason,
} from "@/server/extraction/pdf-reader";

const MULTI_POST_FIXTURE_PAGES = [
  {
    pageNumber: 1,
    method: "pdf_text" as const,
    text: `
Gujarat Public Service Commission (GPSC)
Advt. No. 18/2026-27
Post Name: Assistant Engineer (Civil), Class-2
Total Vacancies: 85
General: 36, EWS: 8, SEBC: 23, SC: 6, ST: 12
Application start: 05-01-2027
Last date to apply: 25-01-2027
`,
  },
  {
    pageNumber: 2,
    method: "pdf_text" as const,
    text: `
Advt. No. 19/2026-27 — Qualification & Pay Scale
Qualification: B.E. / B.Tech (Civil Engineering)
Age limit: 21 to 35 years. Age relaxation as per Gujarat Govt rules.
Pay scale: Level-8 (44900-142400)
General fee: Rs. 100. Reserved fee: Rs. 0
Selection: Preliminary Exam, Main Exam, Interview.
`,
  },
];

describe("Phase 13.7: Advanced PDF Extraction, Legacy Glyphs & Field-Level Evidence", () => {
  it("detects corrupted legacy Gujarati glyph encodings accurately", () => {
    expect(hasCorruptedLegacyGlyphs("1 | Page 04/2026-27 મુ՚ય પરીԟા માટે પાԋ ӽહેરાત ԃમાંક")).toBe(
      true
    );
    expect(
      hasCorruptedLegacyGlyphs("ગુજરાત જાહેર સેવા આયોગ — મદદનીશ ઈજનેર (સિવિલ), વર્ગ-૨")
    ).toBe(false);
  });

  it("tracks exact pageNumber, supportingText, and method across multi-page fixtures", () => {
    const combined = MULTI_POST_FIXTURE_PAGES.map((p) => p.text).join("\n");
    const out = extractDeterministicRecruitmentFields(combined, MULTI_POST_FIXTURE_PAGES);

    expect(out.postCountDetected).toBeGreaterThanOrEqual(2);
    expect(out.vacanciesTotal).toBe(85);
    expect(out.qualificationSummary).toBe("B.E. / B.Tech (Engineering Degree)");
    expect(out.minAge).toBe(21);
    expect(out.maxAgeGeneral).toBe(35);
    expect(out.generalFee).toBe("₹100");
    expect(out.applicationDeadlineIso).toBe("2027-01-25");

    const vacEv = out.fieldEvidence.find((e) => e.field === "vacanciesTotal");
    const qualEv = out.fieldEvidence.find((e) => e.field === "qualificationSummary");
    const feeEv = out.fieldEvidence.find((e) => e.field === "fees");

    expect(vacEv?.pageNumber).toBe(1);
    expect(qualEv?.pageNumber).toBe(2);
    expect(feeEv?.pageNumber).toBe(2);
    expect(qualEv?.method).toBe("pdf_text");
    expect(qualEv?.supportingText.length).toBeGreaterThan(0);
  });

  it("records sanitized non-silent diagnostics on corrupt PDF bytes without throwing", async () => {
    const res = await extractTextFromPdfBytes(Buffer.from("not-a-valid-pdf"));
    expect(res.isScannedOrEmpty).toBe(true);
    expect(res.method).toBe("none");
    expect(res.pages).toEqual([]);
    expect(res.topLevelError).not.toBeNull();
    expect(sanitizeOcrErrorReason(new Error("ENOENT: /tmp/secret/doc.pdf missing"))).toBe(
      "ENOENT: [path] missing"
    );
  });

  it("separates recruitment advertisements from question papers, answer keys, and notices", () => {
    expect(
      classifyPdfDocument({
        title: "NMMS-2027 (Gujarati Medium) SET-A QP",
        url: "https://sebexam.org/AdvertiseFiles/2026/nmms-2027%20set-a%20qp_122026.pdf",
      }).category
    ).toBe("QUESTION_PAPER");

    expect(
      classifyPdfDocument({
        title: "Final Key (Prelim) - 6/2026-27 (Accounts Officer)",
        url: "https://gpsc.gujarat.gov.in/Documents/AdvertismentDocument/FAK-4-6-2026.pdf",
      }).category
    ).toBe("ANSWER_KEY");

    expect(
      classifyPdfDocument({
        title: "How To Apply",
        url: "https://hc-ojas.gujarat.gov.in/AdvtDetailFiles/HOWTOAPPLY.pdf",
      }).category
    ).toBe("IRRELEVANT_OR_INSTRUCTION");

    expect(
      classifyPdfDocument({
        title: "Detailed Advertisement for Recruitment to the Post of LEGAL ASSISTANT",
        url: "https://hc-ojas.gujarat.gov.in/AdvtDetailFiles/999_999_2026_6_29_645.pdf",
      }).isRecruitmentAdvertisement
    ).toBe(true);
  });

  it("resolves Homebrew Poppler and Tesseract binaries when installed on macOS", async () => {
    const pdftoppm = await resolveBinaryPath("pdftoppm");
    const tesseract = await resolveBinaryPath("tesseract");
    if (process.platform === "darwin") {
      expect(pdftoppm).not.toBeNull();
      expect(tesseract).not.toBeNull();
    }
  });
});
