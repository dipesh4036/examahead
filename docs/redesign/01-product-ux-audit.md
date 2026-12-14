# ExamAhead — Phase 11.1: Product, UX & Visual Design Audit

**Baseline Commit:** `1e97668e687e6281377917b5d99f6ff2c3442c18`  
**Audit Date:** 2026-12-14  
**Methods:** Codebase inspection, Impeccable (`operate` / `critique` / `audit` + `detect`), Hallmark (`app` scope), and Playwright visual & DOM sweep across `320px`–`1920px`.

---

## 1. Category Scores (Out of 10, Evidence-Backed)

| Category | Score | Evidence Summary |
|---|---:|---|
| **Visual Design** | **7.0 / 10** | Cohesive Forest & Brass tokens (`#F5F3E8`, `#263C30`, `#B59B62`), clean dark mode (`#111814`), zero purple/blue gradients. Held back by card-in-card containment, uppercase tracked eyebrow labels (`NEXT UPCOMING EXAM`, `Gujarat Exam Companion`), and exposed engineering footer text (`Phase 08 · Auth.js + Google OAuth`). |
| **UX** | **6.0 / 10** | Clear domain features and honest null states, but `/jobs` currently displays non-recruitment items (`OPT-OUT` notices, `Final Answer Key`) with `"Open"` badges, repeats 5x placeholder `"Not published"` / `"Verify official notifi..."` columns per card, and `/exams/calendar` hardcodes `Reference date: 09 Dec 2026 (IST)`. |
| **Navigation** | **6.5 / 10** | Clean 240px collapsible sidebar + mobile bottom nav + `⌘K` search. However, unauthenticated visitors on `/jobs`, `/updates`, `/exams` see workspace sidebar links (`Overview`, `My Applications`, `Saved Resources`, `Notifications`) and header bell/profile buttons that bounce straight to `/login`. |
| **Responsiveness** | **7.5 / 10** | **0 horizontal overflows** across all 9 viewports (`320px`–`1920px`) on all 7 swept routes. However, mobile `/jobs` filter chrome consumes ~360px before the first card, search placeholder truncates (`qua`), and 28 `< 24px` touch-target warnings occur on mobile links/inputs. |
| **Accessibility** | **7.5 / 10** | Skip link, `focus-visible` rings, semantic landmarks, `0` console/page errors. Gaps: `< 24px` inline link targets (`Official PDF`, `Browse public jobs without signing in`), truncated `Verify official notifi...` text, and hidden `1x1` inputs. |
| **Typography** | **7.0 / 10** | `Instrument Serif` + `Geist Sans` + `Noto Sans Gujarati` + `Geist Mono` (`tabular-nums`) are well-configured. However, `Instrument Serif` on dense app headers feels slightly editorial-heavy for Operate mode, and `/login` did not switch copy when `examahead:locale` was set to `gu`. |
| **Consistency** | **7.5 / 10** | Single source of truth in `globals.css` & `design-tokens.ts`; `impeccable detect` returned `0` static findings (`[]`). Minor drift: `app-shell.tsx` coexists unused/parallel with `dashboard-view.tsx`, and arrow glyphs (`->`) are glued to link text in `/login` and `/jobs` (`Details ->`). |
| **Information Architecture** | **6.5 / 10** | Public vs protected split exists (`ProtectedGate`), but `/` still serves a dev placeholder card (`ExamAhead Workspace & Design System`), `/dashboard` bounces unauthenticated users to `/login` while `/jobs` is public, and `/updates` + `/jobs` overlap in notice types. |

---

## 2. Screen-by-Screen Audit (All 22 App Surfaces)

### Public Discovery & Reference Screens
1. **`/` (Home Entry):**
   - *Objective:* Entry point. *Issue [P1]:* Currently a development card (`"Development entry point for the Phase 03 application dashboard"` + `"Open Dashboard"` which bounces unauthenticated users to `/login`). Should route or present an honest, fast public entry into `/jobs` and `/login`.
2. **`/jobs` (Job Discovery):**
   - *Objective:* Search/filter active recruitments. *Issues:* **[P0]** Non-recruitment notices (`17/2025-26 OPT-OUT`, `Final Key (Prelim) - 6/2026-27`) appear with `"Open"` badges; **[P1]** `"Showing 4 of 27 recruitments"` pagination/count mismatch; **[P1]** 5 repetitive empty columns (`Not published`, `As per official notification`, `Verify official notifi...`); **[P2]** Filter strip + tabs consume ~360px on `390px` mobile; **[P2]** `Details ->` arrow glued to text (Hallmark Gate 63).
3. **`/jobs/[slug]` (Job Details):**
   - *Objective:* Inspect eligibility, vacancies, dates, and official PDFs. *Findings:* Sticky summary panel and structured sections are strong; needs clearer separation between uncorroborated `NEEDS_REVIEW` fields and verified fields, plus `>= 44px` mobile action targets.
4. **`/updates` & `/updates/[category]` & `/updates/[slug]`:**
   - *Objective:* Track official notices (Admit Cards, Results, Answer Keys, Corrigenda). *Issues:* **[P1]** `Official PDF` links measure `100x16px` (`< 24px` WCAG 2.5.8 touch height); **[P2]** Category tabs + search bar stack densely on `320px`/`360px`.
5. **`/exams` & `/exams/[slug]` (Exam Directory & Hubs):**
   - *Objective:* Browse exam hubs & lifecycle timelines. *Findings:* Clean directory; empty/unannounced cut-off states are honest.
6. **`/exams/calendar` (Exam Calendar):**
   - *Objective:* Track deadlines & exam dates in IST. *Issues:* **[P0]** Hardcodes `Reference date: 09 Dec 2026 (IST)` and highlights day `9` instead of live `Asia/Kolkata` today (`14 Dec 2026`); **[P1]** `NEXT UPCOMING EXAM` uses tracked uppercase eyebrow styling (Hallmark Gate 67).
7. **`/preparation`, `/preparation/syllabus`, `/preparation/syllabus/[slug]`, `/preparation/papers`:**
   - *Objective:* Access syllabus & previous papers. *Findings:* Papers library shows 4 genuine GPSC PDFs; Syllabus renders honest empty state (`0` rows). Needs clearer cross-linking to `/jobs/[slug]`.

### Authentication & Protected Workspace Screens
8. **`/login` (Google OAuth Sign-In):**
   - *Objective:* Sign in with Google. *Issues:* **[P1]** Footer exposes `"Phase 08 · Auth.js + Google OAuth"`; **[P1]** `"Gujarat Exam Companion"` pill is an eyebrow badge (Hallmark Gate 54); **[P1]** `ગુજરાતી` toggle did not translate `/login` copy via `examahead:locale`; **[P1]** `Browse public jobs without signing in ->` is `16px` tall (`< 24px` touch target) with glued arrow.
9. **`/onboarding`, `/auth/error`:**
   - *Objective:* 5-step candidate profile setup / auth error recovery. *Findings:* Protected by `requireAuthenticatedUser` / `requireOnboardedUser`; interactive OAuth verification remains pending owner credentials.
10. **`/dashboard` (Authenticated Overview):**
    - *Objective:* Personalized deadlines, eligibility summary, recommended jobs, updates. *Findings:* Redirects unauthenticated visitors to `/login?callbackUrl=%2Fdashboard`. Authenticated visual inspection pending live OAuth session.
11. **`/me/applications`, `/me/saved`, `/me/notifications`, `/me/documents`, `/me/profile`, `/settings`:**
    - *Objective:* Personal workspace & profile management. *Findings:* All properly guarded by `ProtectedGate` -> `/login?callbackUrl=...`. Full visual inspection pending authenticated OAuth session.
12. **`/admin/data-health`, `/design-system`:**
    - *Objective:* Admin ingestion monitoring / Dev design playground. *Findings:* `/admin/data-health` redirects unauthenticated users to `/login`; `/design-system` renders all tokens and components cleanly (`HTTP 200`).

---

## 3. User Journey Audit

| Journey | Friction / Failure Found | Severity |
|---|---|---|
| **Discover a job & check eligibility** | `/jobs` surfaces `OPT-OUT` and `Final Key` notices as `"Open"` recruitments, forcing users to click in before realizing it's not an active job posting. | **P0** |
| **Find an upcoming deadline** | `/exams/calendar` highlights `09 Dec 2026` as "today" instead of current IST date, risking missed deadlines. | **P0** |
| **Read an official notice** | `Official PDF` links on `/updates` are `16px` tall on mobile (`< 24px` WCAG AA minimum). | **P1** |
| **Save a recruitment / Track application** | Unauthenticated users see Bookmark & Workspace nav items without a clear inline prompt before bouncing to `/login`. | **P1** |
| **Switch to Gujarati on `/login`** | `/login` copy remains in English when `examahead:locale` is `"gu"`. | **P1** |
| **Complete onboarding / Manage profile** | Code paths verified via unit/API tests; live browser OAuth flow unverified due to manual Google OAuth requirement. | **Pending OAuth** |

---

## 4. Prioritized Findings Summary

- **P0:**
  1. Filter non-recruitment notices (`OPT-OUT`, `Final Key`, `Answer Key`) out of `/jobs` active recruitment listings (or classify accurately at ingestion/query level).
  2. Replace hardcoded `09 Dec 2026` reference date in `/exams/calendar` with live `Asia/Kolkata` date.
- **P1:**
  3. Fix `"Showing 4 of 27 recruitments"` pagination/count discrepancy on `/jobs`.
  4. Remove `"Phase 08 · Auth.js + Google OAuth"` dev footer copy and eyebrow pills on `/login`; translate `/login` cleanly in Gujarati.
  5. Enlarge mobile touch targets (`Official PDF`, `Browse public jobs without signing in`, filter inputs) to `>= 44px` (minimum `24px` WCAG 2.5.8).
  6. Replace `/` dev placeholder with a clear public entry / redirect strategy, and hide or badge auth-only sidebar items for signed-out visitors.
- **P2:**
  7. Collapse repetitive 5-column `"Not published"` placeholders on job cards into compact, conditional metadata chips.
  8. Compact `/jobs` mobile filter header so the first job card appears above the fold on `390px`.
  9. Remove glued arrow characters (`->`) from link/button text (`Details ->`, `Browse public jobs without signing in ->`) per Hallmark Gate 63.
- **P3:**
  10. Remove unused parallel `src/components/layout/app-shell.tsx` or consolidate with `DashboardShell`.
