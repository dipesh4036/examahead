# Phase 11.10 — Whole-App Responsive & Accessibility Hardening

**Baseline Commit:** `d5c07080b96b6cac7cec684362308da899e17e38` (`main`)  
**Design System:** Modern Academic Workbench — Forest & Brass (`DESIGN.md`, `PRODUCT.md`, `ARCHITECTURE.md`)

---

## 1. Carried-Forward P0 & P1 Fixes Implemented

### P0 Fixes
1. **Admin Verification Gate (`src/app/api/admin/data-health/route.ts`)**
   - Validated `sourceCode` strictly against `z.enum(["OJAS", "GPSC", "GPSC_OJAS", "GSSSB", "GPSSB"])`.
   - Blocked `VERIFIED` transitions with `400` when `sourceUrl` and `RecruitmentDocument` count are both empty, and `409 Conflict` when any unresolved `VerificationIssue` remains (`resolved: false`).
   - Removed automatic bulk resolution of `VerificationIssue` rows during recruitment verification.

2. **Profile Unknown State (`src/features/dashboard/context/workspace-api.ts`, `src/features/workspace/types.ts`, `src/features/workspace/components/profile-view.tsx`, `src/features/dashboard/context/profile-notifications-context.tsx`)**
   - Updated `EMPTY_PROFILE` so missing/unhydrated state no longer fabricates `category: "General"`, `gujaratDomicile: true`, or `languages: "Gujarati, English"`.
   - Modeled `category: ""` and `gujaratDomicile: null` explicitly in `AspirantProfile` and `ProfileView`, requiring explicit selection before persistence.

### P1 Responsive & Accessibility Fixes
1. **Calendar Mobile Above-the-Fold (`src/features/calendar/components/exam-calendar-view.tsx`)**
   - Added a collapsible mobile `Filters (N)` toggle (`aria-expanded={mobileFiltersOpen}`) and hid the non-clash summary card on `< md` when zero clashes exist so the next upcoming event and first agenda items appear immediately on `390px` mobile.
2. **Applications Mobile Empty State (`src/features/workspace/components/applications-view.tsx`)**
   - Prioritized the empty state (`No applications tracked yet` + `Discover Jobs`) above the zero-metric strip and filter bar when `applications.length === 0`.
3. **Shell, Focus & Sticky Safe-Area (`src/app/globals.css`, `src/components/layout/application-shell.tsx`)**
   - Switched shell wrapper from `min-h-screen` to `min-h-dvh`.
   - Added `scroll-padding-top: 4.5rem` and `scroll-padding-bottom: 5rem` to `html` so keyboard `Tab` focus is never obscured behind the sticky header or mobile bottom navigation.
4. **WCAG 2.5.3 Label in Name & Landmarks (`src/components/layout/app-header.tsx`, `src/components/layout/app-sidebar.tsx`, `src/features/auth/components/*`, `src/features/onboarding/components/onboarding-wizard.tsx`, `src/features/dashboard/components/exam-calendar.tsx`)**
   - Aligned language switcher `aria-label`s with visible text (`"ગુજરાતી — Switch language to Gujarati"` / `"English — Switch language to English"`).
   - Replaced redundant `aria-label` on the desktop search trigger with `sr-only md:hidden` text and marked decorative `<kbd>⌘K</kbd>` and sidebar initials `aria-hidden="true"`.
   - Scoped sidebar footer `aria-label` to `sidebarCollapsed` state so expanded email/name text is read naturally.
   - Prepended `${day}` to dashboard mini-calendar day button `aria-label`s (`${day} (${iso})`).
   - Added `<main>` landmark and `<h1>` to `AuthErrorView`.

---

## 2. Multi-Viewport & Accessibility Audit Coverage

- **Reproducible Harness:** `scripts/audit-phase-11-10.mjs`
- **Machine-Readable Matrix:** `docs/redesign/phase-11.10-matrix.json` (85 route × viewport × session × theme × locale combinations)
- **Viewports Tested:** `320×844`, `390×844`, `640×360` (landscape), `768×1024`, `1024×768`, `1440×900`, `1920×1080`
- **Sessions Tested (Isolated Synthetic DB Fixtures, cleaned up after run):**
  - Guest (`public` & `auth` routes)
  - Empty authenticated user (`/me/applications` mobile empty state + cross-account `DELETE` `404` isolation check)
  - Populated authenticated user (`/dashboard` desktop light/dark/Gujarati + mobile `390px`, plus all `/me/*` & `/settings` routes)
  - Incomplete onboarding user (`/onboarding`)
  - Admin user (`/admin/data-health`)
- **Measured Results:**
  - Horizontal overflow across all 85 checks: `0`
  - Console / uncaught page errors: `0`
  - Measured CLS across all 85 checks: `0`
  - Cross-account `DELETE` isolation check: `404`
  - Remaining engine note: Chromium (`Google Chrome`) was executed; Firefox and WebKit engines were not run locally.

---

## 3. Skill Evidence Matrix

| Skill | Action & Evidence |
|---|---|
| **Hallmark** (`04977e15`) | App-scope craft, semantic tokens, `:focus-visible`, `sloplint` verified |
| **Astryx** (`983fec7c`) | Accessible Base UI/shadcn anatomy, `aria-expanded`, `aria-pressed`, landmarks (`<main>`, `<h1>`) |
| **Hairline UI** (`fix-*`) | Verified all 7 SHA-256 checksums; applied `min-h-dvh`, `scroll-padding-top/bottom`, `overflow-x: clip`, `color-scheme: light dark`, `prefers-reduced-motion` |
| **21st** (`b4a32b12`) | Reference pattern check for compact mobile disclosure & stepper controls; no runtime/paid generation used |
| **Unslop** (`896748a3`) | Removed mobile empty-state zero-stat clutter on `/me/applications` and redundant clash card on non-clash mobile `/exams/calendar` |
| **Impeccable** (`9196bd73`) | Applied `Operate` / `Read` mode & WCAG 2.2 AA `axe-core` audit; `context` CLI remains sandbox-blocked (manual fallback documented) |
| **Stageshow** (`299140fa`) | Retained installed; deferred to Phase 11.12 showcase |

---

## 4. PASS / FAIL / BLOCKED Matrix

| Gate | Status | Notes |
|---|---|---|
| `bun run arch:check` | **PASS** | 196 files, 0 cycles, 0 boundary violations, 0 unsafe casts |
| `bunx prisma generate && bunx next typegen && bunx tsc --noEmit` | **PASS** | 0 TypeScript errors |
| `bun run lint` | **PASS** | 0 ESLint errors/warnings |
| `bun test` | **PASS** | All test suites passing including `phase11-10-responsive-accessibility.test.ts` |
| `bun run build` | **PASS** | 43/43 routes built |
| Playwright Multi-Viewport & Cross-Account Isolation | **PASS** | 85 checks, 0 overflow, 0 console errors, `404` cross-account isolation |
| Real Interactive Google OAuth & Mobile Device Screen Reader (VoiceOver/TalkBack) | **BLOCKED** | Requires owner local browser OAuth credentials and physical mobile assistive tech |

### Owner Checklist (Google OAuth & Physical Device)
1. Configure `DATABASE_URL`, `AUTH_SECRET`, `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`, and `ADMIN_EMAILS` in `.env.local` (and production Vercel env).
2. Test Google Sign-In -> `/onboarding` -> `/dashboard` -> logout -> second Google account isolation.
3. Verify VoiceOver (iOS Safari) / TalkBack (Android Chrome) reading order on `/jobs`, `/exams/calendar`, `/me/applications`, and `/onboarding`.
