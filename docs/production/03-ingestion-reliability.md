# 03 — Ingestion, Queue, Lease & Cron Reliability

**Primary Files:** `src/server/ingestion/pipeline.ts`, `src/app/api/cron/sync-sources/route.ts`  
**Test Suite:** `src/server/__tests__/phase12-ingestion-and-isolation.test.ts`

## 1. Fixes Implemented
1. **Shared Validated Publisher (`publishExtractionToRecruitment`):**
   - Both `runIngestionBatch` and `processPendingExtractionQueue` now route extracted PDFs through `publishExtractionToRecruitment`.
   - Enforces `verifyIngestionLeaseOwner(leaseOwner)` before publishing (`LeaseConflictError` if lease was lost).
2. **`VERIFIED` Record Protection:**
   - When `existingRec.verificationState === "VERIFIED"`, `publishExtractionToRecruitment` **never** overwrites `Vacancy`, `Salary`, `ApplicationFee`, `EligibilityRule`, `ImportantDate`, or `verificationState`.
   - Instead, it stores `_candidateExtraction` inside `fieldEvidenceJson` (preserving `_adminReview`) and opens a `postExtractionConflict` `VerificationIssue` for human review.
3. **No-Starvation Deferred PDF Queueing:**
   - PDFs discovered beyond `maxPdfs` (`2` per batch) are now enqueued in `SourceDocument` + `ExtractionJob` (`status: "pending"`) instead of being dropped.
   - `processPendingExtractionQueue` publishes succeeded extractions to linked `Recruitment` rows and marks jobs `succeeded`, or schedules exponential backoff with `nextRetryAt` on failure.
4. **Lease Renewal Check:**
   - `runIngestionBatch` now checks `const renewed = await renewIngestionLease(leaseOwner)` and throws `LeaseConflictError` if renewal fails.
5. **Honest Cron Response (`/api/cron/sync-sources`):**
   - Returns `ok: false` when `skippedOverlap`, `sourcesSucceeded === 0`, or `errors.length > 0`, and HTTP `503` when all attempted sources fail.

## 2. Operational Runbook Commands
- **Discovery + bounded extraction (local/manual):**
  `bun -e 'import { runIngestionBatch } from "./src/server/ingestion/pipeline"; console.log(JSON.stringify(await runIngestionBatch({ maxItemsPerSource: 10, maxPdfExtractions: 2 }), null, 2));'`
- **Process pending extraction queue:**
  `bun -e 'import { processPendingExtractionQueue } from "./src/server/ingestion/pipeline"; console.log(JSON.stringify(await processPendingExtractionQueue({ maxJobs: 5 }), null, 2));'`
- **Incident Response:**
  - *Portal outage:* Source errors are isolated per adapter; prior verified records remain intact.
  - *DB DNS failure:* Cron returns `503` / `ok: false`; retry once Neon endpoint is reachable. Never delete `IngestionLock` rows manually unless expired lease recovery is verified.
  - *Gemini quota exhaustion:* `ExtractionJob` records retry with backoff; `NEEDS_REVIEW` records never fabricate data.
