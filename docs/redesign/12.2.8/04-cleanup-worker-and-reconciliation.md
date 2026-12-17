# Phase 12.2.8 — Durable Cleanup Worker, Cron & Reconciliation

- **Outbox Model (`MaterialCleanupJob`):** Persists `materialId`, `reservationId`, `storageKey`, `versionId`, `purpose` (`STAGING`, `SEALED`, `ORPHAN`, `EXPIRED`, `OWNER_DELETE`, `REJECTED`, `INFECTED`), `bytes`, `ownerLedgerId`, `status`, `leaseOwner`, `leaseExpiresAt`, `attempts`, `nextRetryAt`, `lastErrorCode`, `completedAt`.
- **Worker (`src/server/materials/cleanup.ts`):**
  1. Reclaims expired `PENDING` reservations after both `expiresAt` and `signedPutExpiresAt` pass.
  2. Transitions overdue `CommunityMaterial` rows (`retentionDeadlineAt <= now` or `accessExpiresAt <= now`) to `EXPIRED` and enqueues `MaterialCleanupJob`.
  3. Claims due cleanup jobs with atomic lease (`5m`), waits past `stagingCleanupAfterAt` for staging keys, calls `deleteAllVersionsOfKey` + `verifyAllVersionsAbsent`, and retries with exponential backoff (`60s * 2^(attempts-1)`, max `24h`) on any error or remaining version.
  4. Releases `pendingBytes` / `activeBytes` **exactly once** inside a transaction only after `verifyAllVersionsAbsent` returns `true`, and marks `CommunityMaterial` `PURGED`.
  5. `reconcileBucketInventory` lists bounded `storageKey` prefixes and reports orphan keys without blind deletion.
- **Scheduled Cron (`src/app/api/cron/cleanup-materials/route.ts` & `vercel.json`):**
  - Runs daily at `30 2 * * *` (`08:00 IST`) alongside `/api/cron/sync-sources` (`0 1 * * *`).
  - Constant-time `CRON_SECRET` (`crypto.timingSafeEqual`), `Cache-Control: private, no-store`, executes even when `MATERIALS_ENABLED=false`.
  - **SLA Note:** Access cutoff is immediate in DB/API; physical B2 deletion is asynchronous on the next daily cron run.
