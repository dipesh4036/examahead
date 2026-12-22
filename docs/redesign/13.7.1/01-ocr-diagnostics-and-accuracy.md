# Phase 13.7.1 — OCR Diagnostics, Resumable Paging & Compliance Integration

Date: **2026-12-22**
Branch: `feat/phase-13.7.1-ocr-diagnostics` (from `e19d8ae` + merged `feat/phase-13.6.1-legal-security` `d6d7e61`)

## 1. Root-Cause Diagnosis of Phase 13.7 OCR Failures
1. **ArrayBuffer Detachment Bug (`pdf-reader.ts`):** `unpdf`/`pdf.js` detached the input `Uint8Array` buffer during `extractText(bytes)`, causing subsequent `writeFile(pdfPath, bytes)` to write a **0-byte `doc.pdf`** and `pdftoppm` to fail with `Syntax Error: Document stream is empty`. Fixed by cloning with `Uint8Array.from(...)` before `unpdf` and between resumable chunks.
2. **Non-Interactive PATH Resolution (`pdf-reader.ts`):** `which pdftoppm` / `which tesseract` failed when `/opt/homebrew/bin` was absent from non-interactive `PATH`. Added `resolveBinaryPath()` checking env overrides, `/opt/homebrew/bin`, `/usr/local/bin`, `/usr/bin`, and `which`.
3. **Silent OCR Error Swallowing Removed:** Replaced `catch { return null; }` with `OcrPageDiagnostic[]` (`pageNumber`, `method`, `status`, `timeoutMs`, `errorReason`) and `topLevelError`, sanitized via `sanitizeOcrErrorReason()`.
4. **Resumable Paging Beyond 15 Pages:** Added `extractAllPdfPagesResumable()` (`batchPageLimit: 15`, `maxTotalPages: 120`) and wired it into `recovery.ts`, verified on a 17-page PDF (`batchesExecuted: 2`, `processedPages: 17`, `completed: true`, extracted `vacanciesTotal: 55` from Page 17).

## 2. Document Classification & Compliance Breakdown (40 DB PDF Records)
- `classifyPdfDocument()` (`src/server/extraction/pdf-classifier.ts`) separates `RECRUITMENT_ADVERTISEMENT` from `QUESTION_PAPER` (e.g. 20–25 MB NMMS QP PDFs), `ANSWER_KEY` (`FAK-4-6-2026.pdf`), `INTERVIEW_OR_EXAM_NOTICE` (Interview Programmes, DV notices, OPT-OUT), and `IRRELEVANT_OR_INSTRUCTION` (`HOWTOAPPLY.pdf`, `SBIePayDocumentation.pdf`, `Duplicate Marksheet`).
- **Phase 13.6.1 Compliance Gate Preserved:** All 40 DB PDFs belong to `GPSC` (`RESTRICTED`), `SEB` (`RESTRICTED` — TLS), `GPSSB` (`UNVERIFIED`), or `GHC` (`UNVERIFIED`). Automated downloading/OCR on these portals remains blocked (`skipped_compliance`) until explicit processing permission is obtained.

## 3. Real Scanned EN + GU OCR Verification (Visual Comparison)
- Tested on an image-only 2-page PDF (0 embedded text tokens) rendered from `docs/redesign/screenshots/phase-13.7.1/scanned-en-page1.png` and `scanned-gu-page2.png`:
  - `method: "ocr"`, `failedPages: []`, `ocrAvailable: true`
  - Extracted: `vacanciesTotal: 140`, `qualificationSummary: "Bachelor's Degree (Graduate)"`, `minAge: 21`, `maxAgeGeneral: 35`, `salaryDisplay: "₹38,090 / month (Fixed Pay)"`, `generalFee: "₹100"`, `applicationDeadlineIso: "2027-01-30"`.
- **Remaining Blockers:**
  1. Production third-party PDFs remain gated by Phase 13.6.1 source compliance permissions (`GPSC`, `GPSSB`, `GHC`, `SEB`).
  2. Vercel serverless runtime does not ship native `pdftoppm`/`tesseract`; production OCR requires an external open-source worker.
