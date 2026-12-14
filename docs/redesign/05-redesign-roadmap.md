# ExamAhead — Phase 11 Redesign Roadmap (`05-redesign-roadmap.md`)

**Goal:** Execute an incremental, zero-regression UI/UX upgrade toward **Direction 1: Modern Academic Workbench**, fixing all P0/P1 audit findings without breaking existing backend, auth, or tests.

---

## Phase 11.2 — Data Presentation, Dates & P0 Fixes
- **Scope:** Fix P0 UX/data-display defects surfaced in the audit.
- **Files:**
  - `src/server/repositories/recruitment-repository.ts` & `src/features/jobs/utils/filter-jobs.ts`: Exclude non-recruitment classifications (`OPT-OUT`, `Answer Key`, `Final Key`, `Result`, `Admit Card`) from `/jobs` active recruitment listings and fix `"Showing X of Y"` count consistency.
  - `src/features/calendar/components/exam-calendar-view.tsx` & `src/features/dashboard/components/exam-calendar.tsx`: Replace hardcoded `09 Dec 2026` reference date with live `Asia/Kolkata` current date.
  - `src/features/jobs/components/job-listing-card.tsx`: Replace 5x repetitive `"Not published"` / `"Verify official notifi..."` columns with compact conditional metadata chips.

## Phase 11.3 — App Shell, Auth UX & Navigation Clarity
- **Scope:** Clean public vs. authenticated navigation and fix `/login` + `/` UX.
- **Files:**
  - `src/app/page.tsx`: Replace dev placeholder card with clean entry routing to `/jobs` / `/dashboard`.
  - `src/features/auth/components/login-view.tsx`: Remove `"Phase 08 · Auth.js + Google OAuth"` footer copy, remove `"Gujarat Exam Companion"` eyebrow pill, wire Gujarati translations (`examahead:locale`), fix `Browse public jobs without signing in` touch height (`>= 44px`), remove glued arrow.
  - `src/features/dashboard/components/dashboard-view.tsx` & `src/components/layout/app-header.tsx`: Show clean `"Sign in"` action for signed-out visitors instead of dead-end bell/profile buttons; clearly scope workspace sidebar links.
  - `src/components/layout/app-shell.tsx`: Remove or consolidate unused duplicate shell.

## Phase 11.4 — Mobile Touch Targets, Typography & Hallmark Polish
- **Scope:** Resolve all 28 mobile touch-target warnings and Hallmark/Impeccable gates.
- **Files:**
  - `src/features/updates/components/updates-feed-view.tsx` & `src/components/shared/document-link.tsx`: Ensure `Official PDF` and action links meet `>= 44px` mobile touch target (`min-h-11` or padded hit area).
  - `src/features/jobs/components/job-discovery-view.tsx` & `src/features/jobs/components/job-filters.tsx`: Compact mobile filter bar and horizontally scrollable/wrapped category tabs so all 5 tabs (`All Jobs`, `Eligible for Me`, `Closing Soon`, `Upcoming`, `Closed`) are reachable and first job card sits higher on `390px`.
  - `src/app/globals.css`, `src/features/calendar/components/exam-calendar-view.tsx`: Remove tracked-caps eyebrows (`NEXT UPCOMING EXAM`), remove glued `->` text arrows (`Details ->`), tighten Operate-mode heading scale.

## Phase 11.5 — Final Visual Verification & Regression Gate
- Re-run Playwright across all 9 viewports (`320px`–`1920px`), light/dark, English/Gujarati, plus `impeccable detect`, Hallmark `sloplint`, `arch:check`, `tsc --noEmit`, `lint`, `bun test`, and `bun run build`.
