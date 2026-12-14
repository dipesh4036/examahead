# ExamAhead — Phase 11.5: Main Dashboard Redesign (`10-main-dashboard.md`)

**Baseline Commit:** `2bd1f436dd7aaa8a443d754a67b5124c4ebd5d79`  
**Date:** 2026-12-14  

---

## 1. File-Level Changes & Rationale

- **Shared IST Date Utilities (`src/lib/dates.ts`):**
  - Added `getTodayIstIso()`, `formatIstDisplayDate()`, `getIstMonthMeta()`, `shiftMonth()`, and `diffDaysIst()` using `Asia/Kolkata` timezone.
- **Unicode Notice Classification (`src/server/validation/notice-filter.ts`):**
  - Normalized Unicode en-dash (`\u2013`), em-dash (`\u2014`), and figure dashes before matching `opt-out` / `opt - out` so `(OPT – OUT)` notices are excluded from active recruitment lists without destructive DB changes.
- **Server Read Model (`src/app/(workspace)/dashboard/page.tsx` & `src/features/dashboard/types.ts`):**
  - Ranked `Relevant Recruitments` by open/closing-soon status and verified eligibility first (`rankWeight`).
  - Sorted `Priority Deadlines` strictly by earliest upcoming IST `daysRemaining` (`>= 0`), excluding `closed` and `cancelled` notices.
  - Mapped all 7 real update categories (`new_recruitment`, `admit_card`, `result`, `answer_key`, `corrigendum`, `exam_schedule`, `doc_verification`) instead of collapsing unmapped categories into `corrigendum`.
  - Queried the authenticated user's actual `TrackedExam` rows (`recruitmentId`) and passed `hasTrackedExams` + `scopedTotalCount`.
  - Preserved `null` for unknown vacancies/salary/qualification instead of coercing `null` to `"null"`.
- **Dashboard Components (`src/features/dashboard/components/`):**
  - `welcome-banner.tsx`: Replaced hardcoded `Tuesday, 08 Dec 2026 · IST` and demo context copy with compact task-first `PageHeader`, live IST date, `Discover Jobs`, and `Calendar` links.
  - `upcoming-deadlines-panel.tsx`: Replaced hardcoded `#263C30`/`#F5F3E8`/`#B59B62` hexes with semantic tokens, added `Due today` / `Xd left`, and linked directly to `/jobs/[slug]` and official portal URLs.
  - `eligibility-overview.tsx`: Removed `DEFAULT_SUMMARY` mock fallback, added explicit `scopedTotalCount` context, linked rows directly to `/jobs?eligibility=...`, and surfaced profile completion link (`/me/profile`) when incomplete.
  - `recommended-jobs.tsx`: Removed `"mock posts"` copy, collapsed unknown fields into one honest verification notice, and linked directly to `/jobs/[slug]` and official sources.
  - `exam-calendar.tsx`: Replaced fixed `MONTHS` / `2026-12-11` / `2026-12-08` with dynamic `getIstMonthMeta()` / `shiftMonth()` / `getTodayIstIso()`, year-boundary handling, and compact mobile agenda fallback.
  - `latest-updates.tsx`: Added all 7 category tabs, canonical `/updates/[slug]` links, and actual `readUpdateIds` state.
  - `applications-overview.tsx`: Removed double-counted `appliedIds` logic; counts strictly from persisted `applications` stages and links to `/me/applications`.
  - `preparation-overview.tsx`: Accurately labels `"Tracked Exams"` vs `"Available Exam Hubs"` and replaced dead `<Button>` controls with real `<Link>` destinations (`/exams/[slug]`, `/preparation/syllabus`, `/preparation/papers`).

---

## 2. Verification & Audit Evidence

- **Checks & Build:**
  - `bun run arch:check`: **Passed** (`182` files, `0` cycles, `0` boundary violations, `0` unsafe casts)
  - `bunx prisma generate && bunx next typegen && bunx tsc --noEmit`: **Passed** (`0` errors)
  - `bun run lint`: **Passed** (`0` errors, `0` warnings)
  - `bun test`: **56 pass, 0 fail, 288 `expect()` calls across 13 files** (including [phase11-5-dashboard.test.ts](file:///Users/dipesh/Downloads/MyProjects/examahead/src/server/__tests__/phase11-5-dashboard.test.ts))
  - `bun run build`: **Passed** (`43/43` routes + `ƒ Proxy`)
- **Impeccable Detector:** `impeccable detect --json src/components src/features` returned `[]` (**0 findings**).
- **Playwright Production Audit (`http://localhost:3100`):**
  - `/dashboard` unauthenticated redirect verified (`-> /login?callbackUrl=%2Fdashboard`).
  - `/jobs` verified `hasOptOut: false` (unicode en-dash `(OPT – OUT)` excluded).
  - `overflows: []`, `consoleErrors: []`, `pageErrors: []` across `320`, `360`, `390`, `430`, `768`, `1024`, `1280`, `1440`, `1920`.
  - Public verification screenshots saved under `docs/redesign/screenshots/phase-11.5/`.

---

## 3. Remaining Limitations & Carried-Forward Items

1. **Authenticated Live `/dashboard` Visual Capture:** Pending owner Google OAuth sign-in in a live browser session (production auth is strictly enforced; no bypasses added).
2. **Carried Forward to Phase 11.6:** Double pagination on `/jobs` (server 50 vs client 12), repetitive missing metadata on `/jobs` cards, mobile filter bar density on `/jobs`, and duplicate update text on `/updates`.
