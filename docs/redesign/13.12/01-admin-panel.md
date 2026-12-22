# Phase 13.12 — Admin Panel & Data Management

- **Branch:** `feat/phase-13.12-admin-panel` (from `ec20e7e`)
- **Date:** 2026-12-22
- **Design System:** ReUI only (`Frame`, `Badge`, `Alert`, `Switch`) + Deep Teal semantic tokens + EN/GU bilingual toggle

## 1. Delivered Modules

### Admin Repository & Shared DTO Types
- `src/features/admin/types.ts` — Shared TypeScript DTO contracts (`AdminDashboardSnapshot`, `AdminSourceRow`, `AdminRecruitmentRow`, `AdminVerificationIssueRow`, `AdminNotificationSummary`, `MaterialsFeatureFlags`, `CompliancePermission`, `AdminSourceCode`) so `"use client"` components never import `@/server/**`.
- `src/server/repositories/admin-repository.ts` — `getAdminDashboardSnapshot()` returning recruitment counts, 7-field completeness percentages, all 10 source compliance statuses, recent `ScrapeRun` history, sanitized top 50 recruitments (PII stripped from `fieldEvidenceJson`), failed `ExtractionJob`s, `VerificationIssue` reports, and sanitized notification queue counts.

### Admin Pages & Client UI
- `src/app/(admin)/admin/data-health/page.tsx` — Server component guarded by `requireAdminUser("/admin/data-health")` inside `React.Suspense`.
- `src/features/admin/components/admin-dashboard-client.tsx` — 5-tab Admin Dashboard (`Overview & Data Health`, `Recruitments`, `Sources`, `Reports`, `Notifications`) with search, filter, sort, pagination (`PAGE_SIZE = 10`), EN/GU toggle, and two-step inline confirmation for destructive/admin mutations.
- `src/app/(admin)/admin/materials/page.tsx` — Server component guarded by `requireAdminUser("/admin/materials")` inside `React.Suspense`.
- `src/features/admin/components/admin-materials-client.tsx` — Materials Moderation UI displaying `MATERIALS_ENABLED` fail-closed alert, status filters, `MaterialReport` list, and `APPROVE` / `HIDE` / `REJECT` moderation actions (community uploads remain disabled).

### Admin APIs
- `src/app/api/admin/recruitments/route.ts` — `GET` (search/filter/paginate), `POST` (create permitted recruitment with duplicate detection), `PATCH` (edit, verify/reject with optimistic concurrency `expectedUpdatedAt` + `_adminReview` / `_adminReviewHistory` audit trail).
- `src/app/api/admin/sources/route.ts` — `GET` (all 10 sources + Phase 13.6.1 compliance + sync runs + extraction stats) and `POST` (`retry_source` enforcing `isAutomatedIngestionAllowed`, returning `403` on restricted/unverified sources).
- `src/app/api/admin/reports/route.ts` — `GET` (list `VerificationIssue` records with linked recruitment & unpublish status, no complainant PII) and `PATCH` (resolve/reopen issue + optional `unpublishAction: "unpublish" | "republish"` audit trail).
- `src/app/api/admin/notifications/route.ts` — `GET` (sanitized queue summary & recent items without `endpoint`, `p256dh`, `auth`, or user PII) and `POST` (`retry_failed`, `cleanup_expired`, `send_test`, `dispatch_batch`).

## 2. Verification Summary

### Static & Build Checks
- `bun run arch:check`: **Passed** (`232` files scanned, `0` cycles, `0` boundary violations, `0` unsafe casts)
- `bunx prisma validate` & `bunx prisma generate`: **Passed**
- `bunx next typegen` & `bunx tsc --noEmit`: **Passed** (`0` errors)
- `bun run lint`: **Passed** (`0` errors, `0` warnings)
- `bun run build`: **Passed** (production build completed cleanly)

### Isolated PostgreSQL 18 Test Suite (`bun test`)
- **Result:** `178 pass`, `0 fail` across `35` test files (`1033 expect()` calls).
- **New suite:** `src/server/__tests__/phase13-12-admin-panel.test.ts`
  - **Unit / Auth / CSRF:** `401` unauthenticated, `403` non-admin, `403` cross-origin CSRF across all admin routes, `requireAdminUser` route guards, ReUI-only UI contract.
  - **Compliance & Privacy (Isolated DB + Mocked NextAuth Session):** `403` when retrying restricted source (`GPSC`), `0` subscription secrets/PII (`endpoint`, `p256dh`, `auth`, `email`) leaked by `GET /api/admin/notifications`.
  - **Admin Operations (Isolated DB + Mocked NextAuth Session):** `409` optimistic concurrency conflict, `VERIFIED` transition, `VerificationIssue` resolution + `unpublishAction: "unpublish"`, `getAdminDashboardSnapshot()`.
  - **Phase 13.11 Workspace Verification (Mocked NextAuth Session + Real Isolated PostgreSQL 18):** Verified bookmark save (`POST /api/workspace/bookmarks`), application tracking (`POST /api/workspace/applications`), and `listUserSavedResources()`. Note: authentication used a mocked NextAuth `auth()` session helper while all persistence and queries ran against real isolated PostgreSQL 18 (not live Google OAuth).

### 7-Viewport Playwright & `axe-core` Audit
- Tested at `260px`, `320px`, `390px`, `768px`, `1024px`, `1440px`, `2560px`:
  - Unauthenticated `/admin/data-health` and `/admin/materials` both redirected to `/login?callbackUrl=...`.
  - `0` horizontal overflows, `0` console errors, `0` serious/critical `axe-core` violations across all 7 viewports.
  - Screenshots saved under `docs/redesign/screenshots/phase-13.12/`.
