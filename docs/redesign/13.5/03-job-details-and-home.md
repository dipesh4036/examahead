# Phase 13.5 — Complete `/jobs/[slug]` & Public `/` Dashboard

- **`/jobs/[slug]` (`src/app/(public)/jobs/[slug]/page.tsx` + `src/features/jobs/components/job-detail-page-client.tsx`):**
  - Shares `getFrontendRecruitmentBySlug` and `RecruitmentDetailPanel` with the dashboard.
  - Supports bookmarking (`/api/workspace/bookmarks`), Web Share / clipboard copy, official notification PDF, `Back to Recruitments` preserving `returnTo` query filters, `not-found.tsx`, and `error.tsx`.
  - Shows `Apply on official website` only for safe `http:`/`https:` open application links; closed/cancelled/postponed records show a disabled status button.
- **Public Homepage `/` (`src/app/page.tsx`):**
  - Replaced placeholder with `ServerApplicationShell` + `RecruitmentsDashboard` using live PostgreSQL data.
