# Phase 13.7 — OCR & PDF Processing

- **Local Tooling Installed & Verified:**
  - `poppler` (`/opt/homebrew/bin/pdftoppm`, `/opt/homebrew/bin/pdftotext`)
  - `tesseract` (`/opt/homebrew/bin/tesseract`)
  - `tesseract-lang` (`162` language packs including `eng` and `guj`)
- **Bounded Page-by-Page Processing (`src/server/extraction/pdf-reader.ts`):**
  - Removed fixed 3-page limit; `extractTextFromPdfBytes` processes pages in configurable batches (`startPage`, `maxPages`, `batchSize`, `perPageTimeoutMs = 15000`).
  - Supports mixed text + scanned PDFs: pages with valid embedded Unicode text use `unpdf` (`pdf_text`), while scanned pages (`< 40` chars) or pages with corrupted legacy Gujarati glyph encodings (`hasCorruptedLegacyGlyphs`) fall back per-page to `pdftoppm` + `tesseract -l eng+guj` (`pdf_ocr`).
- **Oversized PDFs (`sebexam.org`):**
  - Inspected via `HEAD`: `nmms-2027 (eng.medium) set-a qp_122026.pdf` (`24.89 MB`) and `nmms-2027 (guj.medium) set-a qp_122026.pdf` (`20.53 MB`) are large NMMS question papers rather than recruitment notices. Existing `12 MB` `downloadOfficialPdfSafely` cap was preserved.
