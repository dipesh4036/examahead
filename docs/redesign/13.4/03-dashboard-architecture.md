# Phase 13.4 — Dashboard Architecture

- **Server Entry Points:** `src/app/(workspace)/dashboard/page.tsx` (`requireOnboardedUser`) and `src/app/(public)/jobs/page.tsx` (`getOptionalSessionUser`).
- **Repository:** `queryDashboardRecruitments` in `src/server/repositories/dashboard-repository.ts` + `getFrontendRecruitmentBySlug` in `src/server/repositories/recruitment-repository.ts`.
- **On-Demand APIs:** `GET /api/dashboard/recruitments` (tabbed, searched, authority-filtered, paginated) and `GET /api/dashboard/recruitments/[slug]` (detail + eligibility + URL sanitization).
- **Client UI:** `src/features/dashboard/components/recruitments-dashboard.tsx` and `src/features/dashboard/components/recruitment-detail-panel.tsx`.
