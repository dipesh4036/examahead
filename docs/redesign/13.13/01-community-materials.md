# Phase 13.13 — Community Study Materials

- **Branch:** `feat/phase-13.13-community-materials` (from `9aec882`)
- **Date:** 2026-12-22
- **Design System:** ReUI only (`Frame`, `Badge`, `Alert`, `Switch`) + Deep Teal semantic tokens + EN/GU bilingual toggle

## 1. Delivered Modules

### Workspace Materials UI
- `src/app/(workspace)/preparation/materials/page.tsx` + `src/features/materials/components/materials-library-client.tsx`
  - Protected by `requireOnboardedUser("/preparation/materials")`.
  - Shows fail-closed `Alert` when `MATERIALS_ENABLED=false`.
  - Supports search, exam/category/language filters, cursor pagination, anonymous public author display (`authorLabel: "Anonymous"`), expandable document details, secure download (`requestMaterialDownload`), and inline reporting (`submitMaterialReport`).
- `src/app/(workspace)/preparation/materials/upload/page.tsx` + `src/features/materials/components/material-upload-client.tsx`
  - Protected by `requireOnboardedUser("/preparation/materials/upload")`.
  - Shows fail-closed `Alert` and disables submission when `MATERIALS_UPLOADS_ENABLED=false`.
  - PDF-only drag & drop + file input validating `<= 10 MiB` (`MAX_MATERIAL_BYTES`) and PDF type, upload progress (`0–100%`), anonymous display `Switch`, required `permissionToShare` copyright declaration and `noPiiAttestation`, and EN/GU toggle.
- `src/app/(workspace)/preparation/materials/mine/page.tsx` + `src/features/materials/components/my-materials-client.tsx`
  - Protected by `requireOnboardedUser("/preparation/materials/mine")`.
  - Displays moderation status, scan verdict, moderation reason codes, expiry date, and two-step inline delete confirmation.

### Security & Default Fix
- `src/lib/feature-controls.ts`: Fixed `publicRegistrationEnabled` from fail-open (`!== "false"`) to fail-closed (`=== "true"`), consistent with `.env.example` and all other `ProductionFeatureControls` flags.
- `MATERIALS_ENABLED`, `MATERIALS_UPLOADS_ENABLED`, and `MATERIALS_DOWNLOADS_ENABLED` remain `false` in `.env` and `.env.example`.

## 2. Verification Summary

### Static & Build Checks
- `bun run arch:check`: **Passed** (`236` files scanned, `0` cycles, `0` boundary violations, `0` unsafe casts)
- `bunx prisma validate` & `bunx prisma generate`: **Passed**
- `bunx next typegen` & `bunx tsc --noEmit`: **Passed** (`0` errors)
- `bun run lint`: **Passed** (`0` errors, `0` warnings)
- `bun run build`: **Passed**

### Isolated PostgreSQL 18 (`bun test`)
- **Result:** `188 pass`, `0 fail` across `36` files.
- **New suite:** `src/server/__tests__/phase13-13-community-materials.test.ts`
  - **Mocked vs Real Services Distinction:** Storage and malware scanning in unit/isolated-DB lifecycle tests used `FakeMaterialStorage` and `FakeMaterialScanner`, and NextAuth `auth()` was mocked; all database state, quota accounting, state-machine transitions, expiry/cleanup, and API route guards ran against **real isolated PostgreSQL 18** (`127.0.0.1:55440`). Live Backblaze B2 (`B2_KEY_ID`/`B2_APPLICATION_KEY`) and live ClamAV (`CLAMD_HOST`) were **not** exercised in this local offline test run.

### Playwright & `axe-core` (7 Viewports)
- `260`, `320`, `390`, `768`, `1024`, `1440`, `2560px`: `0` horizontal overflows, `0` console errors, `0` serious/critical `axe-core` violations.
- Unauthenticated `/preparation/materials`, `/preparation/materials/upload`, and `/preparation/materials/mine` all redirected to `/login?callbackUrl=...`.
- Screenshots saved under `docs/redesign/screenshots/phase-13.13/`.

## 3. Remaining Production Blockers (Do NOT Enable Yet)
1. **Operational ClamAV Daemon (`CLAMD_HOST`)**: Deploy and verify live `clamd` connectivity before enabling `MATERIALS_ENABLED` or `MATERIALS_UPLOADS_ENABLED`.
2. **Backblaze B2 Private Bucket & CORS Verification**: Verify live B2 private bucket credentials, CORS rules for browser `PUT` presigned URLs, and multi-version `deleteObjectVersions` in staging.
3. **Legal & Safe-Harbor Review**: Complete copyright takedown/intermediary review before flipping `MATERIALS_ENABLED=true`.
