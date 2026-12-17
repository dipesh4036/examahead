# Phase 12.2.6 — Expiry & Cleanup Handoff (for 12.2.8)

- **Retention Policy (`src/server/materials/expiry.ts`):**
  - Confirmed `ExamCompletionEvidence.completedAt` or date-only `completedDateIso` (end of IST day `23:59:59.999+05:30`) sets `accessExpiresAt` with `0`-day default grace (`14`-day grace only via explicit policy config).
  - Cancelled, postponed, or unknown completion sets `retentionState = REVIEW_REQUIRED` and finite `180`-day ceiling from upload.
  - Read-time queries (`listApprovedMaterials`, `getSignedDownloadForMaterial`) enforce `accessExpiresAt > now` and `retentionDeadlineAt > now` even before the cron worker runs.
- **Phase 12.2.8 Cleanup Worker Contract:** Process `DELETE_PENDING` and expired rows in bounded batches, delete both `quarantine/` and `sealed/` objects, call `verifyAbsent(key)`, and only then release `MaterialQuotaLedger` bytes and transition to `PURGED`. Never touch official `Syllabus`, `QuestionPaper`, or `RecruitmentDocument`.
