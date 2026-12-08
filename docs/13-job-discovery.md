# 13 — Job Discovery (`/jobs`)

## Purpose
Provides a bilingual (`en` / `gu`), URL-synchronized recruitment discovery experience inside the ExamAhead `(dashboard)` shell.

## Files
- `src/app/(dashboard)/jobs/page.tsx` — Route entry wrapped in `React.Suspense`.
- `src/features/jobs/components/job-discovery-view.tsx` — Search bar, 5 navigation tabs (`All Jobs`, `Eligible for Me`, `Closing Soon`, `Upcoming`, `Closed`), collapsible desktop filter rail, mobile filter `Sheet`, active filter chips, sort dropdown, list/grid toggle, and pagination.
- `src/features/jobs/components/job-filters.tsx` — Multi-criteria filter controls (authority, qualification, department, job class, employment type, salary band, experience, eligibility, deadline window, saved-only).
- `src/features/jobs/components/job-listing-card.tsx` — Compact editorial card supporting list and grid layouts, bookmark toggle, days-remaining indicator, and link to `/jobs/[slug]`.
- `src/features/jobs/hooks/use-job-filters.ts` & `src/features/jobs/utils/filter-jobs.ts` — URL search parameter synchronization and deterministic filtering/sorting.
