# Phase 13.14 — Final UI/UX, Security, Legal & Production Audit

- **Branch:** `feat/phase-13.14-final-launch-audit` (from `e5c6204`)
- **Date:** 2026-12-22

## 1. P0, P1 & P2 Findings & Status

### P0 — Critical Blockers
| ID | Area | Finding | Status |
|---|---|---|---|
| P0-1 | UI/UX | Plain-text placeholder stubs on `/login`, `/auth/error`, `/onboarding`, `/me/profile`, `/settings`, `/me/documents`, `/preparation`, `/exams/[slug]` | **FIXED** — Replaced all 8 routes with real ReUI + Deep Teal implementations (`login/page.tsx`, `auth/error/page.tsx`, `onboarding-form.tsx`, `profile-settings-client.tsx`, `documents-checklist-client.tsx`, `preparation/page.tsx`, `exams/[slug]/page.tsx`). |
| P0-2 | Compliance | Restricted/unpublished records leaked in `dashboard-repository.ts` (`closing_soon`, `saved`), `recruitment-repository.ts` (`listVerifiedRecruitments`), and `pipeline.ts` (`processPendingExtractionQueue` missing per-source `isPdfProcessingAllowed` / `isGeminiProcessingAllowedForSource`) | **FIXED** — Enforced `isSourceRestrictedFromPublicApi`, `isEmergencyUnpublished`, `isPdfProcessingAllowed`, and `isGeminiProcessingAllowedForSource`. |
| P0-3 | Legal | `[Owner Action Required]` placeholders on `/contact` and `/privacy-policy` for Data Fiduciary legal name, registered address, and Grievance Officer email (IT Rules 2021 & DPDP Act 2023) | **OPEN (Owner Action Required)** — Kept explicit owner-action notice visible; cannot be fabricated by engineering. |

### P1 — High Priority
| ID | Area | Finding | Status |
|---|---|---|---|
| P1-1 | Security | Unauthenticated IDOR on `PATCH`/`DELETE /api/notifications/push/subscribe` and unguarded `upsert` in `POST` | **FIXED** — Required authenticated ownership or guest `auth` secret proof in `subscribe/route.ts`. |
| P1-2 | Security | `PUBLIC_REGISTRATION_ENABLED=false` did not block new Google OAuth `User` creation in `src/auth.ts` `signIn` | **FIXED** — Blocked new users in `callbacks.signIn` when `publicRegistrationEnabled === false`. |
| P1-3 | Security | `/api/cron/sync-sources` & `/api/cron/dispatch-notifications` used non-timing-safe `!==`, lacked `no-store` & `maxDuration` | **FIXED** — Switched to `isAuthorizedCronRequest` (`timingSafeEqual`), `Cache-Control: private, no-store`, and `export const maxDuration = 60`. |
| P1-4 | Compliance | `/api/admin/data-health` `retry_source` skipped `isAutomatedIngestionAllowed` check and audit `logEvent` | **FIXED** — Enforced `403` on restricted/disabled sources + `logEvent` audit logging. |
| P1-5 | Privacy | `exportUserPersonalData` omitted notifications, topic progress, document checklists, and push metadata; `deleteUserAccount` risked FK error on `MaterialUploadReservation` | **FIXED** — Expanded `exportUserPersonalData` and added pre-delete cleanup in `deleteUserAccount` (`src/lib/dal.ts`). |
| P1-6 | SEO | Missing `src/app/robots.ts`, `src/app/sitemap.ts`, and `metadataBase`/OG metadata in `src/app/layout.tsx` | **FIXED** — Added `robots.ts` (disallowing `/admin`, `/me`, `/dashboard`, `/login`, `/preparation/materials`, `/settings`, `/onboarding`, `/api`), `sitemap.ts`, and OG metadata. |
| P1-7 | Accessibility | `axe-core` caught `label-content-name-mismatch` on `/dashboard` and `color-contrast` on `/preparation/materials/upload` | **FIXED** — Fixed both; re-verified `0` serious/critical `axe-core` violations across all audited routes. |

### P2 — Remaining Hardening (Documented / Non-Blocking for Read-Only Launch)
- Sequential Web Push pagination beyond 200 active subscriptions (`web-push.ts`) and `cacheComponents` React `cache()` deduping (`dal.ts`) — safe while `WEB_PUSH_ENABLED=false`.
- General non-recruitment `/api/reports` submissions without `recruitmentSlug` log metadata only (needs dedicated `GeneralReport` table in a future migration).
- `pdfBytes` raw Gemini fallback redaction and `ImportantDate` multi-page updates — safe while `PDF_DOWNLOAD_ENABLED=false` and `GEMINI_PROCESSING_ENABLED=false`.
- In-app full-page notification history on `/me/notifications` and global persisted EN/GU toggle across shell navigation.

## 2. Real Service Verification (Read-Only)
| Service | Status | Evidence |
|---|---|---|
| **Neon PostgreSQL** | **VERIFIED (Read-Only)** | Connected cleanly: `81` recruitments (`14` open, `2` verified), `70` updates, `5` exams, `10` sources (`GPRB` & `MUNICIPAL` lastStatus=`failed`). |
| **Backblaze B2** | **VERIFIED (Read-Only)** | `BackblazeB2Storage.listObjectVersions("materials/", { maxKeys: 5 })` authenticated & succeeded against `https://s3.eu-central-003.backblazeb2.com` (`eu-central-003`). |
| **ClamAV (`CLAMD_HOST`)** | **NOT CONFIGURED** | `CLAMD_HOST` unset; scanner fails closed. Blocks enabling community materials. |
| **Web Push (`VAPID_*`)** | **NOT CONFIGURED** | `VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` unset; `webPushEnabled: false` fail-closed. |
| **Google OAuth** | **CONFIGURED / NOT LIVE-TESTED** | `AUTH_GOOGLE_ID` & `AUTH_GOOGLE_SECRET` set; interactive Google consent screen not invoked in automated headless browser (tested via real isolated PostgreSQL NextAuth `Session` cookie). |
