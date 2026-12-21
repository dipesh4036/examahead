# Phase 13.3 — Original Sidebar Audit (`c38ead8`)

## Audited Reference Files (`backup/pre-phase-13.0.1`)
- `src/config/navigation.ts`: Defined `discover`, `prepare`, `workspace`, `account`, and `admin` navigation groups, `isNavItemActive`, and `resolveBreadcrumbLabel`.
- `src/components/layout/app-sidebar.tsx`: Sticky white sidebar with right border, `ExamAhead` wordmark, primary & workspace sections, onboarding banner, and user/sign-in footer.
- `src/components/layout/app-header.tsx`: Sticky header with mobile menu/logo, desktop breadcrumb, and auth controls.
- `src/components/layout/mobile-navigation.tsx`: Fixed bottom navigation with `More` drawer trigger.
- `src/components/layout/server-application-shell.tsx`: Server wrapper reading `getShellCapabilities()` inside `<Suspense>`.

## Preserved & Refined for Phase 13.3
- Recreated clean ReUI + Tailwind v4 shell without legacy `theme-toggle.tsx`, fake notification counters, command search modal, or legacy `components/ui/*`.
- Desktop sidebar widths: `195px` (`md`, `768px–1023px`) and `228px` (`lg`, `>=1024px`).
- Added `3px` right-side active indicator (`after:w-[3px] after:bg-primary`) alongside `#E5F4EF` (`bg-selected`) and `#00675B` (`text-selected-foreground`).
