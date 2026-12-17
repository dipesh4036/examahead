# Phase 12.2.8 — Completion Evidence & Expiry Engine

- **Schema (`ExamCompletionEvidence`):** Stores `examId`, optional `stageId`, `authority`, `evidenceType`, `state` (`CONFIRMED`, `TENTATIVE`, `POSTPONED`, `CANCELLED`, `SUPERSEDED`), `completedAt`, `completedDateIso`, `isDateOnly`, `sourceUrl` (HTTPS required), `reviewerId`, `revision`, and `observedAt`.
- **Evidence Service (`src/server/materials/evidence.ts`):**
  - `recordExamCompletionEvidence` creates a new revision and atomically recomputes `accessExpiresAt`, `retentionDeadlineAt`, `retentionState`, and `evidenceRevision` across active materials for that exam/stage scope without resurrecting `PURGED` or `DELETE_PENDING` rows.
  - Date-only confirmed completion uses `23:59:59.999+05:30` (IST); `0` days post-completion grace (`MATERIALS_POLICY.defaultGraceDays = 0`); unknown/cancelled/postponed/tentative uses `REVIEW_REQUIRED` with `180`-day ceiling from upload.
  - Materials already past expiry on evidence ingest immediately transition to `EXPIRED` and enqueue a `MaterialCleanupJob`.
- **Availability Predicate:** `isMaterialAvailable(mat, now)` requires `APPROVED`, `CLEAN`, `retentionDeadlineAt > now`, and `accessExpiresAt > now` across list, download, report, and moderation.
