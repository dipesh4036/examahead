# ExamAhead — Phase 11.2: Routing & Navigation Architecture (`06-routing-architecture.md`)

**Baseline Commit:** `815dbd5f03e4bf7448bc17d07009a1f323096fd8`  
**Date:** 2026-12-14  

---

## 1. Before & After Route Tree

### Before
```
src/app/
├── page.tsx                  # Development placeholder card
├── design-system/page.tsx    # Unguarded in production
├── (auth)/                   # login, onboarding, auth/error
└── (dashboard)/              # Mixed public + workspace + admin routes
    ├── layout.tsx
    ├── admin/data-health/
    ├── dashboard/
    ├── exams/, jobs/, preparation/, updates/
    └── me/*, settings/
```

### After
```
src/
├── proxy.ts                  # Lightweight Next.js 16 pre-filtering (no DB, no cookie-as-auth)
└── app/
    ├── page.tsx              # DAL session check -> /jobs (guest), /onboarding, or /dashboard
    ├── design-system/        # Dev-only (gated to /jobs in production by proxy.ts)
    ├── (public)/             # layout.tsx (DashboardShell) -> jobs, updates, exams, preparation
    ├── (auth)/               # login, onboarding, auth/error
    ├── (workspace)/          # layout.tsx (DashboardShell) -> dashboard, me/*, settings
    ├── (admin)/              # layout.tsx (DashboardShell) -> admin/data-health
    └── api/                  # auth, cron, admin, onboarding, profile, workspace/*
```

All existing URLs, deep links, and bookmarks remain 100% unchanged.

---

## 2. File-Level Changes

- **Added:**
  - `src/proxy.ts` — Next.js 16 `proxy()` for production `/design-system` gating, `/login?callbackUrl=` sanitization, and `/jobs?auth=` -> `/jobs?authority=` normalization.
  - `src/app/(public)/layout.tsx`, `src/app/(workspace)/layout.tsx`, `src/app/(admin)/layout.tsx`.
  - `src/server/validation/notice-filter.ts` — Pure `NON_RECRUITMENT_TITLE_TERMS` and `isNonRecruitmentNoticeTitle()`.
  - `src/server/__tests__/phase11-2-routing-and-nav.test.ts` — Regression tests for proxy, navigation filtering, breadcrumbs, and P0 notice exclusion.
- **Modified:**
  - `src/app/page.tsx` — Routes guests to `/jobs`, incomplete-onboarding users to `/onboarding`, and onboarded users to `/dashboard` via `getOptionalSessionUser()`.
  - `src/config/navigation.ts` — Centralized typed groups (`discover`, `prepare`, `workspace`, `account`, `admin`), `getVisibleNavItems()`, `isNavItemActive()`, and `resolveBreadcrumbLabel()`.
  - `src/components/layout/app-sidebar.tsx`, `app-header.tsx`, `mobile-navigation.tsx` — Session-aware navigation; signed-out visitors see `Discover` + `Prepare` + `Sign in` CTA instead of dead-end workspace links or profile popovers.
  - `src/app/(public)/jobs/page.tsx` — Fixed `authority` vs `auth` query parameter resolution.
  - `src/features/jobs/components/job-discovery-view.tsx` — Fixed `PAGE_SIZE = 12` and `"Showing X–Y of Z recruitments"` count formatting.
  - `src/server/repositories/recruitment-repository.ts` — Excluded non-recruitment notices (`OPT-OUT`, `Final Key`, `Answer Key`, `Corrigendum`, etc.) from `listFrontendRecruitmentsPaginated` without destructive DB deletes.
  - `src/features/calendar/components/exam-calendar-view.tsx` — Replaced hardcoded `2026-12-09` / `09 Dec 2026` with live `Asia/Kolkata` date (`getTodayIstIso()`).

---

## 3. Authentication & Proxy Flow

```mermaid
flowchart TD
  Req["Incoming Request"] --> Proxy["src/proxy.ts (No DB, No Cookie Auth)"]
  Proxy -->|"prod + /design-system"| RedirJobs["307 -> /jobs"]
  Proxy -->|"/login + unsafe callbackUrl"| Sanitize["307 -> /login?callbackUrl=/dashboard"]
  Proxy -->|"/jobs?auth=X"| NormAuth["307 -> /jobs?authority=X"]
  Proxy -->|"Pass"| Route["App Router Server Component / API"]
  Route -->|"Public"| RenderPub["Render Public Content"]
  Route -->|"Protected / Admin"| DAL["DAL: auth() + DB Session + Role Check"]
  DAL -->|"No Session"| Login["Redirect /login?callbackUrl=..."]
  DAL -->|"Not Onboarded"| Onboard["Redirect /onboarding"]
  DAL -->|"Authorized"| RenderPriv["Render Workspace / Admin"]
```

---

## 4. Verification Results & Remaining Limitations

- `bun run arch:check`: **Passed** (`174` files, `0` cycles, `0` boundary violations, `0` unsafe casts)
- `bunx next typegen && bunx tsc --noEmit`: **Passed** (`0` errors)
- `bun run lint`: **Passed** (`0` errors, `0` warnings)
- `bun test`: **45 pass, 0 fail, 164 expect() calls across 10 files**
- **Remaining Limitations:** Interactive Google OAuth sign-in and live browser testing of authenticated `/dashboard` and `/me/*` states remain pending owner Google OAuth credentials in a live browser session.
