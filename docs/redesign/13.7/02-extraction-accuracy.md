# Phase 13.7 — Extraction Accuracy

- Inspected real PDFs across `GPSC`, `GPSSB`, `HC-OJAS`, `OJAS`, and `SEB`:
  - Identified legacy/corrupted Gujarati glyph substitution in several `GPSC`/`GPSSB` PDFs (e.g., `મુ՚ય પરીԟા`, `ӽહેરાત`).
  - Enhanced `deterministic-parser.ts` with multi-post detection (`postCountDetected`), Gujarati/English category vacancy parsing, age range (`20 to 35` / `૨૧ થી ૩૫ વર્ષ`), fixed-pay/pay-matrix salary, fees, dates, selection stages, and syllabus topics.
- `gemini-extractor.ts` runs deterministic PDF/OCR extraction first and invokes Gemini only for unresolved fields when `GEMINI_API_KEY` is configured within free-tier rate limits.
