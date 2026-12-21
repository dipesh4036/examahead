# Phase 13.4 — Handoff

## Completed
- Branch: `feat/phase-13.4-dashboard` (from `37be75d`).
- D+++ master-detail Recruitments dashboard implemented on `/dashboard` (protected) and `/jobs` (public browse) with live PostgreSQL data, search, authority filter, `Latest | Closing soon | Saved` tabs, on-demand detail panel, and mobile full-screen detail view.
- `QUERY_MISSING` and `MAPPING_MISSING` gaps in `recruitment-repository.ts` resolved; `77` real DB records audited honestly.

## Restrictions Preserved
- Not merged into `main` or deployed to production.
- `MATERIALS_ENABLED` not enabled; production DB not modified.
