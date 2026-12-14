# ExamAhead — Phase 11.4: Application Shell (`09-application-shell.md`)

**Baseline Commit:** `ccbfe3c7993fd20435e6e96effede22815bb8a0c`  
**Date:** 2026-12-14  

---

## 1. File-Level Changes

- **Canonical Shell Extraction:**
  - Created `src/components/layout/application-shell.tsx` (`ApplicationShell`) as the single shared production shell with aligned `<Suspense>` fallbacks (`md:w-16 lg:w-60` sidebar, `h-14 md:h-16` header).
  - Created `src/components/layout/shell-capabilities-context.tsx` (`ShellCapabilitiesProvider`, `useShellCapabilities`) and `src/components/layout/server-application-shell.tsx` (`ServerApplicationShell`) backed by `getShellCapabilities()` in `src/lib/dal.ts`.
  - Updated `src/app/(public)/layout.tsx`, `src/app/(workspace)/layout.tsx`, and `src/app/(admin)/layout.tsx` to use `ServerApplicationShell`.
  - Updated `src/features/dashboard/components/dashboard-view.tsx` to re-export `ApplicationShell as DashboardShell` (eliminating duplicate shell markup).
- **Session-Aware Navigation & Taxonomy:**
  - Created `src/config/notifications.ts` (`NOTIFICATION_CATEGORY_META`), removing the `mock-workspace` dependency from `app-header.tsx`.
  - Updated `src/config/navigation.ts` with `requiresOnboarded`, `getMobilePrimaryNavItems()`, `isNavSubItemActive()`, and `getQuickSearchLinks()` (filtering `Cmd+K` destinations by session & admin capability).
  - Updated `src/components/layout/app-sidebar.tsx` (URL-driven `authority` active state, `768px` compact rail, `1024px+` collapsible sidebar, guest `Sign in` & incomplete-onboarding `/onboarding` CTA).
  - Updated `src/components/layout/app-header.tsx` & `theme-toggle.tsx` (ghost controls, `aria-current="page"` breadcrumbs, safe `callbackUrl`, removed `resetDemoData` from header profile menu).
  - Updated `src/components/layout/mobile-navigation.tsx` (5-item cap, session-aware `More` drawer header & actions).
- **Tests:**
  - Added `src/server/__tests__/phase11-4-shell-nav.test.ts`.

---

## 2. Breakpoint Contract

| Width | Shell Behavior |
|---|---|
| `320–767px` | `h-14` compact header + 5-item bottom nav (`Jobs`, `Updates`, `Exams`, `Calendar`, `More` for guests; `Overview`, `Jobs`, `Updates`, `Exams`, `More` for onboarded) + `More` sheet |
| `768–1023px` | `64px` (`w-16`) compact icon rail + `h-16` sticky header (prevents cramped tablet content) |
| `1024–1920px+` | Collapsible `240px` / `64px` desktop sidebar (`w-60` / `w-16`) + `h-16` sticky header |

---

## 3. Verification & Audit Evidence

- **Playwright Production Audit (`http://localhost:3100`):**
  - Tested `320x640`, `360x740`, `390x844`, `430x932`, `640x360` (short landscape), `768x1024`, `1024x768`, `1280x800`, `1440x900`, `1920x1080` across `/jobs`, `/updates`, `/exams/calendar`, `/preparation`:
  - `overflows: []`, `consoleErrors: []`, `pageErrors: []`, `Cmd+K` `dialogVisible: true` + `Escape` verified.
  - Screenshots saved under `docs/redesign/screenshots/phase-11.4/` (`shell-1440-expanded.png`, `shell-1440-collapsed.png`, `shell-1440-dark.png`, `shell-1440-gu.png`, `shell-768-tablet.png`, `shell-320-mobile.png`, `shell-390-mobile.png`, `shell-390-more-sheet.png`).
- **Impeccable Detector:** `impeccable detect --json src/components src/features` returned `[]` (**0 findings**).
- **Checks & Build:**
  - `bun run arch:check`: **Passed** (`180` files, `0` cycles, `0` boundary violations, `0` unsafe casts)
  - `bunx prisma generate && bunx next typegen && bunx tsc --noEmit`: **Passed** (`0` errors)
  - `bun run lint`: **Passed** (`0` errors, `0` warnings)
  - `bun test`: **52 pass, 0 fail, 274 `expect()` calls across 12 files**
  - `bun run build`: **Passed** (`43/43` routes + `ƒ Proxy`)

---

## 4. Remaining Limitations & Carried-Forward Items

1. **Interactive Authenticated Visual Inspection:** Live browser screenshots of authenticated `/dashboard`, `/me/*`, and `/admin/data-health` shell states remain pending owner Google OAuth credentials.
2. **Carried Forward to Phase 11.6:** Double pagination (server 50 vs client 12), en-dash `(OPT – OUT)` notice exclusion, repetitive missing metadata, job/filter density, and duplicate update text.
