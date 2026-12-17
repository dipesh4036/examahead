# Phase 12.2.9 — P0 Security & P1 Data Correctness Fixes

## P0 Fixes Verified by TDD (`src/server/__tests__/phase12-2-9-launch-audit.test.ts`)
1. **Strict B2 Endpoint Hostname (`src/server/materials/storage/b2.ts`):** `validateB2EndpointAndRegion` now enforces exact `https://s3.<region>.backblazeb2.com` with no custom port, credentials, path, query, or hash.
2. **Version-Pinned Operations (`storage/{types,b2,fake}.ts`, `service.ts`, `scanner/types.ts`):**
   - `completeMaterialUpload` uses a unique per-attempt immutable key (`sealed/${publicId}-${attemptToken}.pdf`), pins `head.versionId` on `readBoundedBytes` and `copyImmutable`, re-checks `PENDING` + `expiresAt > now` inside the final transaction, and never overwrites live material state on a losing attempt.
   - `getSignedDownloadForMaterial` pins `versionId: mat.sealedVersionId` on `createSignedGet` and uses `Serializable` isolation with `P2034` retry for global egress accounting.
   - `listObjectVersions` throws `VERSION_LIST_INCOMPLETE` if truncated rather than treating truncated listings as absent.
3. **Cleanup Isolation & Lease Fencing (`src/server/materials/cleanup.ts`, `service.ts`):**
   - `ORPHAN` cleanup jobs re-check `CommunityMaterial` (`storageKey`) and active `MaterialUploadReservation` (`stagingKey`) before deleting, and never transition a live material to `PURGED`.
   - Owner deletion of `RESERVED` uploads waits for `max(expiresAt, signedPutExpiresAt) + safetyBuffer` and queues `STAGING` cleanup releasing `pendingBytes` (not `activeBytes`).
   - Both success and retry/error writes in `cleanup.ts` and `scanner/types.ts` are fenced by `{ id, status: "CLAIMED", leaseOwner }`; quota mismatches throw `QUOTA_MISMATCH` rather than silently clamping.
4. **Scanner Cron & Completion Evidence Scope (`cron-auth.ts`, `evidence.ts`, `/api/admin/materials/evidence`):**
   - `handleCleanupMaterialsCron` orchestrates `processPendingScanJobs` (when `CLAMD_HOST` is configured) + `runMaterialsCleanupBatch` and reports safe backlog counts.
   - `recordExamCompletionEvidence` scopes stage-specific evidence to `stageId`, and `stageId = null` to exam-wide materials unless `applyToAllStages: true` is explicitly specified. Added admin API `/api/admin/materials/evidence` and operational health summary on `/admin/materials`.

## P1 Dashboard Completeness (`src/server/repositories/dashboard-repository.ts`)
- Increased keyset scan window to `batchSize = 50`, `maxPages = 12` (up to `600` rows per query) for `New Recruitments` and `Closing Soon` while preserving indexed keyset cursors and deterministic tie-breakers.
