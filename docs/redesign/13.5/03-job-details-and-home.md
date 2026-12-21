# Phase 13.5 — Home Overview, Dedicated Jobs Page & Redesigned Detail Panel

- **Home Overview (`/` & `/dashboard`):**
  - `HomeOverviewDashboard` prioritizes `New Recruitments` first, `Closing Soon` second, followed by visually quiet `Upcoming Exams` and `Latest Updates` with `View all` links.
  - Desktop `55%` left discovery / `45%` right sticky preview (`RecruitmentDetailPanel`), zero KPI cards or welcome banners.
- **Redesigned Detail Panel (`RecruitmentDetailPanel`):**
  - Clean hierarchy: Board + Advt. No., Title, Save/Share, Status `Badge`, `Apply by 30 Dec 2026` + remaining days, immediate `Apply Online` (strictly for direct application portals like OJAS/GPSC-OJAS/HC-OJAS; generic URLs labeled `Official source`) + `Official PDF`, clean key-value rows hiding unavailable optional fields, and one consolidated missing-information `Alert`.
- **Dedicated Jobs Page (`/jobs`):**
  - `JobsDirectoryClient` provides a full-width discovery list (no permanent right preview) with search, `Latest | Closing soon | Saved` tabs, Board, Qualification, Status, and Sort filters, `Load more` pagination, and scroll/filter preservation when returning from `/jobs/[slug]`.
