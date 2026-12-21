# Phase 13.6 — Handoff

- Branch: `feat/phase-13.6-data-recovery` (from `5e05261`).
- PDF byte extraction (`unpdf` + optional `tesseract` OCR hook) and deterministic-first pipeline are wired in `src/server/extraction/pdf-reader.ts`, `gemini-extractor.ts`, and `recovery.ts`.
- To recover the remaining `10` scanned PDFs, install `poppler` (`pdftoppm`) and `tesseract` (`eng+guj`) on the worker host or run Gemini extraction with `GEMINI_API_KEY` in a dedicated backend sync job.
- Not merged into `main` or deployed; production DB kept read-only.
