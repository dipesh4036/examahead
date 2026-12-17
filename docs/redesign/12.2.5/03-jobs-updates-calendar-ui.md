# Phase 12.2.5 — Jobs, Updates & Calendar UI Summary

- **Home (`/dashboard`):** Header → `New Recruitments` (5) → `Closing Soon` (3, `/jobs?tab=closing_soon&sort=closing_soon`) → `Latest Updates` (5) → `Upcoming Exams` (3) → `Activity & Study` (separate `My Applications`, `Saved Jobs`, `Syllabus & Previous Papers`).
- **Jobs (`/jobs`):** `JobListingCard` now surfaces `Published: <date>` alongside `adNumber` and `RecruitmentStatusBadge`, keeping `DataTrustBadge` honest (`verified` vs `extracted`) and `isClosingSoonJob` aligned with Home.
- **Updates (`/updates`):** Preserves all category routes, server pagination, and IST publication dates.
- **Calendar (`/exams/calendar`):** Mobile defaults to Agenda view when no explicit `view` param is present; `.ics` export strictly exports the selected/visible scope without falling back to all events when empty.
- **ReUI / Primitive Provenance:** Retained existing `@base-ui/react` + Deep Teal primitives; no unverified external imports.

---

## UI Library & Dependency Cleanup (Consolidated in Phase 12.2.5)

- **Installed Free ReUI Components (`@reui` registry, MIT):**
  - `src/components/reui/badge.tsx` (`@reui/badge`)
  - `src/components/reui/alert.tsx` (`@reui/alert`)
  - `src/components/reui/frame.tsx` (`@reui/frame`)
- **Removed Unused Dependencies (`package.json` & `bun.lock`):**
  - `@gsap/react` (0 references in `src/`)
  - `next-themes` (0 references in `src/`; replaced by `src/components/providers/theme-provider.tsx`)
- **Retained Dependencies (Verified Active):**
  - `@base-ui/react`, `class-variance-authority`, `cn`, `lucide-react`, `shadcn`, `tw-animate-css` (required by ReUI & `src/components/ui/*` primitives), `gsap` (used by `src/lib/motion.ts` in dev-only `design-system-preview.tsx`), `cheerio`, `zod`.
- **Removed Unused Legacy Dashboard Components (`0` callers):**
  - `src/features/dashboard/components/applications-overview.tsx`
  - `src/features/dashboard/components/eligibility-overview.tsx`
  - `src/features/dashboard/components/preparation-overview.tsx`
  - `src/features/dashboard/components/recommended-jobs.tsx`
  - `src/features/dashboard/components/welcome-banner.tsx`
- **Legacy Token Cleanup:**
  - Replaced all remaining `brass` / `text-brass-text` / `bg-brass` / `border-brass` / `stroke-brass` / `variant="brass"` references across `src/` with semantic Deep Teal tokens (`text-link`, `bg-primary`, `border-primary`, `stroke-primary`, `variant="teal"`), and removed the deprecated `--brass*` aliases from `globals.css`, `design-tokens.ts`, `badge.tsx`, and `phase11-3-design-system.test.ts`.
