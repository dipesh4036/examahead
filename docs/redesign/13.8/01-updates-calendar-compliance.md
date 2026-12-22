# Phase 13.8 — Compliance, Updates & Exam Calendar Architecture

Date: **2026-12-22**
Branch: `feat/phase-13.8-updates-calendar` (from `3d2cb2f`)

## 1. Compliance Fix First
- **Separated Hyperlinking vs Content Reproduction (`src/server/compliance/source-registry.ts`):**
  - `isSourceHyperlinkAllowed()`: checks `hyperlinkingPermission === "ALLOWED"`.
  - `isSourceContentReproductionAllowed()` & `isSourceAllowedForPublicPublication()`: checks `reproductionPermission === "ALLOWED"` (or explicit `RESTRICTED_SOURCE_PUBLICATION_ENABLED=true`).
  - `isSourceRestrictedFromPublicApi()`: returns `true` for `RESTRICTED` sources (`GPSC`, `GPSC_OJAS`) when `RESTRICTED_SOURCE_PUBLICATION_ENABLED !== "true"`.
- **Consistent Enforcement:** Applied `isSourceRestrictedFromPublicApi` + `isEmergencyUnpublished` across `recruitment-repository.ts` (Jobs, Updates, Update Details, Calendar) and `dashboard-repository.ts` (Home feeds and `/api/dashboard/recruitments`). Restricted OCR and ingestion remain disabled.

## 2. Updates (`/updates` & `/updates/[slug]`)
- `UpdatesFeedClient` (`src/features/updates/components/updates-feed-client.tsx`): Chronological date-grouped feed with search, board filter, 7 category filters (`All Updates`, `Call Letters`, `Results`, `Answer Keys`, `Exam Dates`, `Corrections`, `Other Notices`), `Load more`, share, official source link, and related recruitment link. Recruitment advertisements (`new-recruitment`) are excluded.
- `UpdateDetailClient` (`src/features/updates/components/update-detail-client.tsx`): Displays title, authority, advertisement number, published date, permitted summary (EN/GU), corrigendum diffs, related recruitment link, official source link, and independence disclaimer, with loading, error, and 404 states.

## 3. Exam Calendar (`/exams/calendar`)
- `ExamCalendarClient` (`src/features/calendar/components/exam-calendar-client.tsx`): Uses `Asia/Kolkata` (`getTodayIstIso()`), deduplicates identical `(recruitmentId, type, dateIso)` events, supports Month grid + Selected date panel on desktop, Agenda list view by default on mobile, Today/Prev/Next month controls, Month/List toggle, board & event type filters, and semantic status labels (`Confirmed`, `Tentative`, `Postponed`, `Cancelled`).

## 4. Verification Summary
- `bun install --frozen-lockfile`, `bun run arch:check` (`201 files, 0 violations`), `prisma validate/generate`, `next typegen`, `tsc --noEmit`: **PASS**
- `bun run lint`: **0 errors, 0 warnings** (fixed unused `toRecruitmentStatus` in `recruitment-repository.ts`)
- `bun test` (isolated PostgreSQL 18): **149 pass, 0 fail** across 31 files (`822 expect()` calls), including `src/server/__tests__/phase13-8-updates-calendar.test.ts`
- `bun run build`: **PASS** (`64/64` static pages)
- **7-Viewport Playwright + `axe-core` (`260`–`2560px`):** `0` horizontal overflow, `0` console errors, `0` serious/critical WCAG 2.1 AA violations.
