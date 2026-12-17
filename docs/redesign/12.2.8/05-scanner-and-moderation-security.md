# Phase 12.2.8 — ClamAV Scanner & Moderation Security

- **Scanner Pipeline (`src/server/materials/scanner/{types,clamav,fake}.ts`):**
  - `MaterialScanJob` tracks durable scan jobs with atomic lease, `expectedSha256`, attempts, and retry backoff.
  - `processPendingScanJobs` reads bounded bytes from B2, verifies `sha256 === expectedSha256`, and invokes `MaterialScannerAdapter`:
    - `CLEAN` -> transitions `QUARANTINED` to `PENDING_REVIEW` and records `scannedSha256`, `scannerEngine`, `scannerSignatureVersion`, `scannedAt`.
    - `INFECTED` -> transitions `QUARANTINED` to `HIDDEN` and enqueues `MaterialCleanupJob` (`purpose: "INFECTED"`).
    - `SCAN_FAILED` -> remains `QUARANTINED` (`SCAN_FAILED`, never public) and schedules retry.
  - `ClamAvScanner` (`clamav.ts`) connects to local/private `CLAMD_HOST:CLAMD_PORT` via `VERSION` + `INSTREAM` protocol, failing closed when unconfigured or unreachable.
- **Operational Status:** `clamscan`/`clamdscan` is not installed on Vercel serverless or this host; ClamAV worker deployment remains **BLOCKED** until owner provisions a private ClamAV worker container/host. `FakeMaterialScanner` is test-only.
