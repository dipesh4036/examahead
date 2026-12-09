# 25 — Gemini PDF Extraction & Cross-Check Validation

## Extraction (`src/server/extraction/`)
- `extractRecruitmentFromPdfText()` normalizes Gujarati numerals, computes SHA-256 (`computeSha256`), and checks `SourceDocument` / `ExtractionJob` cache before calling `gemini-2.5-flash` (free tier).
- Treats PDF text strictly as untrusted data; validates JSON output with `geminiExtractionSchema` (Zod) and preserves `null` for unknown values.

## Validation (`src/server/validation/cross-check.ts`)
- `validateExtractedRecruitment()` cross-checks extracted deadlines against HTML listing dates and flags missing `adNumber`, missing `pdfPageEvidence`, or `uncertainFields` as `NEEDS_REVIEW` with `VerificationIssue` entries.
