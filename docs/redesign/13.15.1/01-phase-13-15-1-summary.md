# Phase 13.15.1 — Live Services, ClamAV, B2 CORS, Push Config & Branding

- **Branch:** `feat/phase-13.15.1-live-services` (from `dd8f190`)
- **Date:** 2026-12-22

## 1. Status Matrix (LIVE vs MOCKED vs PASSED vs BLOCKED)

| Service / Check | Status | Details |
|---|---|---|
| **Backblaze B2 CORS & Storage** | **LIVE PASSED** | Configured `PutBucketCorsCommand` on `eu-central-003` with ONLY `https://examahead.in` and `http://localhost:3000` (`PUT`, `HEAD`, `MaxAgeSeconds: 3600`, no `*`). Live presigned `PUT` (`200`), pinned `versionId` `GET` (`200`), unsigned `GET` (`401`), and `deleteAllVersionsOfKey` (`true`). |
| **ClamAV Native macOS (`clamav 1.5.5`)** | **LIVE PASSED** | Installed via Homebrew, updated signatures via `freshclam` (`28219`), configured `clamd` on `127.0.0.1:3310` ONLY (`CLAMD_HOST="127.0.0.1"`, `CLAMD_PORT="3310"` in `.env`), verified live `CLEAN` PDF and `INFECTED` EICAR scan. |
| **Web Push & VAPID Config** | **PASSED (Crypto + Local SW + Isolated DB)** | Fixed `src/app/api/notifications/push/config/route.ts` with `await connection()` (`ƒ` dynamic, `Cache-Control: private, no-store`), verified `enabled: true` & `hasPublicKey: true` at runtime when `WEB_PUSH_ENABLED=true`. Live FCM/Apple push requires setting keys & `WEB_PUSH_ENABLED=true` on Vercel HTTPS. |
| **Google OAuth** | **LOCAL PASSED / LIVE INTERACTIVE BLOCKED** | Credentials & callback URL verified (`302` to `accounts.google.com`). Completing live Google consent screen in browser requires interactive owner Google login. |
| **Logo & Favicon Branding** | **CONCEPTS READY / REPLACEMENT BLOCKED (Pending Owner Approval)** | Generated 3 Deep Teal (`#00675B`) previews under `docs/redesign/13.15.1/brand-concepts/` (`concept-1-geometric.png`, `concept-2-book-motion.png`, `concept-3-ea-monogram.png`). Existing `public/icons/*` untouched pending owner approval. |

## 2. Automated Verification
- `bun install --frozen-lockfile`: **PASSED**
- `bun run arch:check`: **PASSED** (`248` files, `0` violations)
- `bunx prisma validate` & `bunx prisma generate`: **PASSED**
- `bunx next typegen` & `bunx tsc --noEmit`: **PASSED** (`0` errors)
- `bun run lint`: **PASSED** (`0` errors, `0` warnings)
- Isolated PostgreSQL 18 `bun test`: **211 pass, 0 fail** (`40` files)
- `bun run build`: **PASSED** (`77/77` pages; `/api/notifications/push/config` is `ƒ` dynamic)
- Playwright + `axe-core` (`260`, `320`, `390`, `768`, `1024`, `1440`, `2560px` on `/`, `/login`, `/register`): `0` failures.

## 3. Native macOS ClamAV Uninstall & Cleanup Commands
If you want to remove local Homebrew ClamAV later:
```bash
pkill -f clamd || true
brew uninstall clamav
rm -rf /opt/homebrew/etc/clamav /opt/homebrew/var/lib/clamav
```
*(In production, run `clamd` on a private VPC/WireGuard worker and never expose port `3310` publicly.)*
