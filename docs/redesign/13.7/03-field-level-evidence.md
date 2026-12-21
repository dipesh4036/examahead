# Phase 13.7 — Field-Level Evidence

- Removed hardcoded `Page 1/...` evidence in `gemini-extractor.ts`; `extractDeterministicRecruitmentFields(text, pages)` now locates the actual `pageNumber`, `supportingText` snippet (`<= 160` chars), `method` (`pdf_text`, `pdf_ocr`, `html_text`), and `confidence` (`high` / `medium`) for each extracted field.
- `recovery.ts` stores per-field evidence under `fieldEvidenceJson.fields` (preserving any legacy array evidence under `legacyEvidence`), never overwrites `VERIFIED` or non-null values, and flags deadline mismatches in `fieldEvidenceJson.conflicts` with `verificationState: "NEEDS_REVIEW"`.
