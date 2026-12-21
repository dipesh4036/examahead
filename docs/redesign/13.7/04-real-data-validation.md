# Phase 13.7 — Real Data Validation (Isolated PostgreSQL Clone)

Cloned all `77` records (`70` recruitment candidates, `38` PDF references) into an isolated PostgreSQL 18 instance (production DB kept read-only) and executed recovery twice:

- **PDF Processing (`38` attempted):** `36` downloaded (`94.7%`), `26` extracted text (`68.4%`), `10` scanned/empty (`26.3%`), `2` failed due to `>12 MB` size limit (`5.3%`).
- **Before vs. After Coverage (`77` total / `70` candidates):**
  - `vacanciesTotal`: `1` → `4`
  - `educationSummary`: `1` → `8`
  - `ageLimits`: `0` → `1`
  - `salary`: `0` → `1`
  - `appStart` / `appClose` / `feeDate` / `examDate`: `2 / 15 / 1 / 3` (preserved without fabrication)
- **Run 1:** `9` real records enriched with field-level evidence.
- **Run 2 (Idempotency):** `recoveredCount: 0` across all `77` scanned records.
- **Unresolved Fields:** Historical records whose attached PDFs are short opt-out/call-letter/question-paper notices or pure image scans without embedded text/notice tables remain honestly marked unresolved rather than fabricated.
