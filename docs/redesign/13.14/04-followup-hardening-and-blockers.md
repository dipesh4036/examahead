# Phase 13.14 — Follow-Up Hardening & Blockers Summary

- **Baseline:** `05258b0` -> **Branch:** `feat/phase-13.14-final-launch-audit`

## 1. Completed Fixes
1. **Fail-Closed Source Compliance (`src/server/compliance/source-registry.ts`)**:
   - Fixed `isSourceRestrictedFromPublicApi` so `UNVERIFIED` and unknown (`null`) sources are blocked (`entry === null || entry.reproductionPermission !== "ALLOWED"`), matching `isSourceAllowedForPublicPublication`.
   - Documented all 10 sources in `docs/redesign/13.14/03-source-permissions-audit.md` (`0` of `81` Neon recruitment records are currently publicly publishable until at least one source has verified `ALLOWED` permission).
   - Updated Home empty state (`home-overview-dashboard.tsx`) to honestly explain why 0 public recruitments are shown and link to `/exams/calendar`, `/preparation`, and `/report-incorrect-information`.
2. **General-Report Persistence (`prisma/schema.prisma`, `src/app/api/reports/route.ts`, `src/app/api/admin/reports/route.ts`, `src/server/repositories/admin-repository.ts`, `src/features/admin/types.ts`)**:
   - Made `VerificationIssue.recruitmentId` nullable (`String?`) so `POST /api/reports` persists general copyright, privacy, and content removal reports even when `recruitmentSlug` is absent, and Admin Reports surfaces them cleanly under `GENERAL`.
3. **Web Push Cursor Pagination & VAPID Crypto (`src/server/notifications/web-push.ts`, `src/server/__tests__/phase13-14-compliance-push.test.ts`)**:
   - Replaced single `take: maxSubs` query with cursor-based pagination (`orderBy: { id: "asc" }`, `batchSize = 100`) + bounded concurrency (`10`) + `8000ms` per-delivery timeout.
   - Verified real `webPush.generateVAPIDKeys()` + `webPush.generateRequestDetails` payload encryption/VAPID signing and `115`-subscription isolated DB pagination + `410` cleanup (`198 pass, 0 fail` across `38` test files).
4. **Backblaze B2 CORS Check (Read-Only)**:
   - Verified `GetBucketCorsCommand` on live `eu-central-003` bucket: returned `The CORS configuration does not exist` (`corsConfigured: false`).

## 2. Remaining Blockers (Owner Action Required)
1. **Owner Legal & Grievance Details (P0)**: `/contact` and `/privacy-policy` still display `[Owner Action Required]` because genuine owner legal entity name, registered address, and Grievance Officer name/email have not been provided yet (never fabricated).
2. **Source Permission Verification (P0 for Public Feed)**: All 10 government sources are currently `RESTRICTED` or `UNVERIFIED`; `0/81` records are publicly publishable until written/verified permission is established for at least one source.
3. **Live Google OAuth Interactive Verification**: Requires interactive browser sign-in by owner with Google Cloud Console callback URI configured.
4. **VAPID Keys & Live Push (`WEB_PUSH_ENABLED=false`)**: Generate and configure `VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` in Vercel before enabling push.
5. **B2 CORS & ClamAV (`MATERIALS_ENABLED=false`)**: Configure B2 bucket CORS for browser `PUT` uploads and deploy reachable `CLAMD_HOST` before enabling community materials.
