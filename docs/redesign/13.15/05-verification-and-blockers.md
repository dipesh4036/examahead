# Phase 13.15 — Verification & Remaining Blockers

- **Branch:** `feat/phase-13.15-production-services` (from `405747d`)
- **Date:** 2026-12-22
- **Scope Preserved:** Home (`src/app/page.tsx`) and legal contact pages (`src/app/(public)/contact/page.tsx`, `privacy-policy`, etc.) were NOT modified. Fallback branding (`public/icons/*`) was NOT replaced pending owner approval.

## 1. Live vs Mocked Service Verification Matrix

| Service | Verification Type | Result |
|---|---|---|
| **Backblaze B2** (`eu-central-003`) | **LIVE** (`createSignedPut`, `headObject`, `createSignedGet`, unsigned `GET`, `deleteAllVersionsOfKey`, `verifyAllVersionsAbsent`, `GetBucketCorsCommand`) | Presigned `PUT` `200`, pinned `versionId` `GET` `200` (bytes matched), unsigned `GET` `401` (private), deleted all test versions (`true`). **Blocker:** `GetBucketCorsCommand` returned `The CORS configuration does not exist`. |
| **Neon PostgreSQL** | **LIVE (Read-Only)** | Verified connected (`81` recruitments, `10` sources). No production writes performed. |
| **ClamAV (`ClamAvScanner`)** | **LOOPBACK TCP** (no `clamd` installed on host) | Fixed `src/server/materials/scanner/clamav.ts` (`CLAMD_TIMEOUT` timer + `zVERSION`/`zINSTREAM` half-open handling under Bun 1.2.5). Verified `CLEAN`, `INFECTED` (EICAR), `CLAMD_TIMEOUT`, and `ECONNREFUSED`. |
| **Web Push / VAPID** | **CRYPTO + ISOLATED DB** | Verified `webPush.generateVAPIDKeys()` + `generateRequestDetails` signing/encryption and `115`-subscription cursor pagination. Live browser FCM/Apple push requires setting `VAPID_PUBLIC_KEY`/`VAPID_PRIVATE_KEY` and `WEB_PUSH_ENABLED="true"` in Vercel. |
| **Google OAuth** | **ISOLATED DB + CODE AUDIT** | Verified Auth.js config, callback URLs, and fail-closed `PUBLIC_REGISTRATION_ENABLED=false`. Live Google interactive consent screen requires owner browser test. |

## 2. Automated Verification Summary
- `bun install --frozen-lockfile`: **Passed**
- `bun run arch:check`: **Passed** (`248` files scanned, `0` cycles, `0` boundary violations)
- `bunx prisma validate` & `bunx prisma generate`: **Passed**
- `bunx next typegen` & `bunx tsc --noEmit`: **Passed** (`0` errors)
- `bun run lint`: **Passed** (`0` errors, `0` warnings)
- Isolated PostgreSQL 18 `bun test`: **211 pass, 0 fail** across `40` files.
- `bun run build`: **Passed** (`77/77` pages)
- Playwright + `axe-core` (`260`, `320`, `390`, `768`, `1024`, `1440`, `2560px` on `/`, `/login`, `/register`): `0` failures (`0` overflow, `0` console errors, `0` serious/critical violations).

## 3. Remaining Owner Blockers
1. Configure **Backblaze B2 CORS** rule on `eu-central-003` bucket (see `03-b2-and-clamav-setup.md`).
2. Provision private **ClamAV (`CLAMD_HOST`)** worker before enabling `MATERIALS_ENABLED=true`.
3. Generate & add **VAPID keys** in Vercel (`02-vapid-web-push-setup.md`) before enabling `WEB_PUSH_ENABLED=true`.
4. Verify **Google Cloud Console** OAuth callback URLs (`01-google-oauth-verification.md`) and test interactive Google login.
5. Select & approve one of the **3 Gemini Nano Banana Pro** logo concepts (`04-branding-and-logo-prompts.md`) before generating `logo.svg`, `favicon.ico`, `icon-192.png`, `icon-512.png`, `apple-touch-icon.png`, and `opengraph-image.png`.
