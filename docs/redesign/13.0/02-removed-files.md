# Phase 13.0 — Removed Legacy Files & Dependencies

## Removed Files (21 total)
- **Legacy Dashboard UI:** `src/features/dashboard/components/{dashboard-view,new-recruitments,upcoming-deadlines-panel,exam-calendar,latest-updates}.tsx` (replaced by `DashboardPlaceholder` using ReUI `Frame`, `Badge`, `Alert`).
- **Legacy Design Experiment & Motion:** `src/features/design-system/design-system-preview.tsx`, `src/lib/motion.ts`, `src/components/brand/stepwell-motif.tsx`.
- **Duplicate Shell & Unused Shared Cards:** `src/components/layout/app-shell.tsx`, `src/components/shared/{calendar-preview,exam-card,job-card,notification-item}.tsx`.
- **Unused/Replaced `ui/` Primitives:** `src/components/ui/card.tsx` (migrated `auth-error-view.tsx` to `@/components/reui/frame`), `src/components/ui/radio-group.tsx` (0 usages).
- **Dead Mock Data Files (0 runtime imports):** `src/features/{dashboard/data/mock-data,jobs/data/mock-jobs,calendar/data/mock-calendar,preparation/data/mock-preparation,updates/data/mock-updates,workspace/data/mock-workspace}.ts`.

## Removed Dependencies
- `gsap` (`^3.15.1`) removed from `package.json` and `bun.lock`.
