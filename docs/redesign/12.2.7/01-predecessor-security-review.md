# Phase 12.2.7 — Predecessor Security & Completeness Review

- **Predecessor HEAD:** `f56db2caa242d7cc80cf0800b9a51e1022da0a42` (`origin/main`), GitHub Actions CI `50118486596` (`completed` / `success`).
- **Predecessor Phase 12.2.6 Commit:** `ebc1a8ddbd4f56264c1df30e376cdc78320d0f6e`, CI `50117442854` (`success`).
- **Phase 12.2.5 Closure Status (resolved in `f56db2c`):**
  - ReUI `Badge` (`@/components/reui/badge`) & `Alert` (`@/components/reui/alert`) consolidated; `src/components/ui/badge.tsx` removed.
  - Keyset pagination applied to `src/server/repositories/dashboard-repository.ts` replacing `take: 60`.
  - Hallmark `sloplint.mjs` (`--scope component --json`) returned `0 FAIL, 0 REFLEX, 0 WARN` across dashboard, jobs, updates, and calendar views; `8/8` Playwright + `axe-core` routes passed; `123/123` isolated PostgreSQL tests passed.

## Section 2 Mandatory Recovery Findings Verified in Code

### A. Upload Reservation & Idempotency Lifecycle
1. **`initiateMaterialUpload` (`src/server/materials/service.ts`):** Replays issued a fresh 300s `createSignedPut` using `Date.now()` without capping against `ex.expiresAt`/`ex.signedPutExpiresAt`, and did not compare a canonical request fingerprint (`409` on payload mismatch).
2. **`completeMaterialUpload` (`src/server/materials/service.ts`):** Generated a random `sealed/${uuid}.pdf` and copied before DB CAS, risking orphan sealed objects on concurrent completion or DB failure; lacked durable cleanup intent (`MaterialCleanupIntent` / `stagingCleanupAfterAt`) for staging replay and failed transactions.
3. **Staging URL Replay:** Presigned PUT URLs cannot be revoked; cleanup must persist `stagingCleanupAfterAt` past `max(expiresAt, signedPutExpiresAt) + safetyBuffer` for Phase 12.2.8 reconciliation, without releasing quota prematurely.
4. **`readBoundedBytes` (`src/server/materials/storage/r2.ts`):** Buffered full `res.arrayBuffer()` before checking `maxBytes`. Must stream chunks, check `Content-Length`, and cancel/abort after `maxBytes + 1` bytes.
5. **`requestOwnMaterialDeletion` (`src/server/materials/service.ts`):** Used non-CAS `update({ where: { id } })` and `MaterialUploadReservation.owner` had `onDelete: Restrict` while `CommunityMaterial.uploader` had `SetNull`; must use `(id, uploaderId, version)` CAS and durable cleanup intent.
6. **Environment Documentation:** `.env.example` is gitignored by `.gitignore` (`.env*`), so `docs/redesign/12.2.7/environment.example` is tracked as the non-secret reference.

### B. Download Security, Moderation & Expiry
1. **`getSignedDownloadForMaterial` (`src/server/materials/service.ts`):** Capped TTL by `accessExpiresAt` only, omitting `retentionDeadlineAt` and `< 1s` remaining check.
2. **`moderateMaterial` (`src/server/materials/service.ts`):** Did not enforce `retentionDeadlineAt > now`, `accessExpiresAt > now`, `sha256` presence, or storage object existence/size before `APPROVE`, nor require `reasonCode` on `REJECT`/`HIDE`.
3. **Scanner Absence:** No malware scanner exists yet; UI must show `NOT_SCANNED`/`SCAN_FAILED`/`INFECTED` truthfully, disable `APPROVE` unless `scanVerdict === "CLEAN"` with matching sealed hash, and provide no `Mark clean` button.
4. **`computeMaterialRetention` (`src/server/materials/expiry.ts`):** Regex + `new Date()` normalized invalid calendar days (e.g. `2026-02-30` -> `2026-03-02`); must validate exact calendar dates, finite timestamps, and bounded non-negative `graceDays`.
5. **Report & Admin List (`report/route.ts`, `materials-repository.ts`):** Report route checked only `status === "APPROVED"` instead of full availability predicate; `listAdminMaterials` lacked validated enum/category/exam filters and cursor pagination.
6. **API Helpers (`api-helpers.ts`) & R2 SigV4 (`r2.ts`):** Need `Referrer-Policy: no-referrer` + `Cache-Control: private, no-store`, no raw signed URLs/keys in logs/errors, and browser-safe `Content-Length` handling (browser supplies `Content-Length` automatically on `File`/`Blob` PUT; do not set forbidden `Content-Length` header in JS).
