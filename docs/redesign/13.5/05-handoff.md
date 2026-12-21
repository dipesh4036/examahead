# Phase 13.5 — Handoff

## Completed
- Branch: `feat/phase-13.5-recruitment-details` (from `63d6fc7`).
- Deterministic Gujarati/English parser, idempotent recovery service, complete `/jobs/[slug]` page, and public `/` dashboard implemented and verified.

## Remaining Blockers / Next Backend Phase
- `GPRB` (`https://lrdgujarat2021.in`) and `MUNICIPAL` (`https://ahmedabadcity.gov.in`) sync sources are currently failing upstream.
- Upstream PDF downloads/OCR or `GEMINI_API_KEY` runs in a dedicated backend sync phase are needed to populate `salary`, `fees`, `ageLimits`, and `vacancyCategory` for historical records whose HTML notices omit them.
- Not merged into `main` or deployed; production DB kept read-only.
