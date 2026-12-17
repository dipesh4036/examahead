# Phase 12.2.5 — Jobs, Updates & Calendar UI Summary

- **Home (`/dashboard`):** Header → `New Recruitments` (5) → `Closing Soon` (3, `/jobs?tab=closing_soon&sort=closing_soon`) → `Latest Updates` (5) → `Upcoming Exams` (3) → `Activity & Study` (separate `My Applications`, `Saved Jobs`, `Syllabus & Previous Papers`).
- **Jobs (`/jobs`):** `JobListingCard` now surfaces `Published: <date>` alongside `adNumber` and `RecruitmentStatusBadge`, keeping `DataTrustBadge` honest (`verified` vs `extracted`) and `isClosingSoonJob` aligned with Home.
- **Updates (`/updates`):** Preserves all category routes, server pagination, and IST publication dates.
- **Calendar (`/exams/calendar`):** Mobile defaults to Agenda view when no explicit `view` param is present; `.ics` export strictly exports the selected/visible scope without falling back to all events when empty.
- **ReUI / Primitive Provenance:** Retained existing `@base-ui/react` + Deep Teal primitives; no unverified external imports.
