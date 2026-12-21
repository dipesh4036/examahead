# Phase 13.5 — Deterministic Data Recovery

- **Parser (`src/server/extraction/deterministic-parser.ts`):** Added deterministic Gujarati + English extraction for total & category vacancies (`General`, `EWS`, `SEBC`, `SC`, `ST`), educational qualifications, age limits (`20 to 35` / `૨૧ થી ૩૫ વર્ષ`) & relaxation, salary/fixed-pay/pay scale, application fees, start/closing/fee/exam dates, selection stages, and syllabus topics.
- **Extractor Fallback (`src/server/extraction/gemini-extractor.ts`):** Integrated deterministic fallback into `extractRecruitmentFromPdfText` when `GEMINI_API_KEY` is unconfigured.
- **Idempotent Recovery (`src/server/ingestion/recovery.ts`):** Added `runIdempotentRecruitmentRecovery()` and `measureRecruitmentFieldCoverage()`, strictly skipping `VERIFIED` records and never overwriting non-null values. Production DB remained read-only.
