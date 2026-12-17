# Phase 12.2.1 — Community Study Materials Architecture Preflight (No Implementation)

**Scope:** Architecture, free private object storage comparison, security/moderation, and exam-stage expiry design only. No schema migration or upload UI is implemented in Phase 12.2.1.

---

## 1. Current Schema & Constraints

- **Existing Exam Relations (`prisma/schema.prisma:334-440`):** `Exam` (`id`, `slug`, `authorityId`, `recruitmentId?`) links to `ExamStage` (`id`, `examId`, `name`), `CalendarEvent` (`dateIso`, `eventType`, `status`), `Syllabus` (`0` rows in live DB), and `QuestionPaper` (`4` GPSC rows in live DB).
- **User Deletion (`prisma/schema.prisma:15-37`):** User-owned workspace tables cascade on `User` delete (`onDelete: Cascade`). For community materials, if a user deletes their account, either anonymize/nullify `uploaderId` on approved public materials (retaining takedown audit) or cascade-delete pending/private uploads.
- **Database Constraint:** Neon PostgreSQL free tier must **not** store PDF blobs (`bytea`); store metadata + generated object keys only.

---

## 2. Free Private Object Storage Comparison (Verified Current Docs)

| Provider | Free Storage | Free Egress | Operations / Limits | Commercial / Billing Notes | Fit for ExamAhead |
|---|---|---|---|---|---|
| **Cloudflare R2** | **10 GB-month** (always free) | **Unlimited ($0.00/GB)** | 1M Class A (writes), 10M Class B (reads) / month | Requires payment method on file for R2 activation; zero egress fees prevent surprise bandwidth bills | **Best technical fit** (pending owner payment-method/account approval) |
| **Backblaze B2** | **10 GB** (always free) | **3x average monthly storage** (~30 GB/mo at 10 GB), or unlimited via Cloudflare CDN partner | $0.01/GB beyond 3x egress | Requires account; S3-compatible API | **Strong backup** if Cloudflare R2 is not used |
| **Supabase Storage** | **1 GB** hard cap (no overage on free) | **5 GB** standard + **5 GB** cached / month | **Auto-pauses after 7 consecutive days** of inactivity | Free tier pauses if idle; 1 GB cap is tight for PDFs | **Not recommended** due to 1 GB cap and 7-day pause |

---

## 3. Security, Privacy & Moderation Architecture

1. **Authenticated Uploads & Anonymous Public Authorship:** Require verified Auth.js session (`userId` stored privately in DB for abuse/rate-limiting/takedown, **never** exposed in public API responses or UI).
2. **File & Content Verification:** Enforce strict byte cap (e.g., 10 MB), PDF-only magic-byte check (`%PDF-`), generated UUID object keys (`materials/<examId>/<uuid>.pdf`), and `Content-Disposition: attachment` via short-lived signed URLs. **MIME/extension checks are not malware scanning.**
3. **Private Quarantine & Moderation:** New uploads land in a **private quarantine prefix** (`quarantine/`) and `moderationState = PENDING`. Unscanned/unapproved files are **never** publicly downloadable.
4. **Anti-PII & Copyright Attestation:** Mandatory uploader checkbox attesting non-copyrighted/permissible study notes and **no Aadhaar, hall tickets, or personal exam documents**. Server-side rate/storage quotas per user.
5. **Report & Takedown:** Authenticated `MaterialReport` endpoint with immediate auto-hide threshold + admin review queue.

---

## 4. Exam-Stage Expiry & Daily Cleanup Worker

- **Expiry Anchor:** Tie `CommunityMaterial` to `Exam` and optional `ExamStage` (`examStageId`). Compute expiry from the **confirmed official completion** of that exam/stage (not `application_close` or tentative dates).
- **Postponement / Rescheduling / Unknown Completion:** If an exam/stage is `postponed`, `cancelled`, or completion date is unknown, mark material `retentionState = REVIEW_REQUIRED` with a finite max-retention ceiling (proposed: 180 days from upload unless extended by admin).
- **Daily Cleanup Cron (Compatible with Vercel Hobby `0 1 * * *` UTC):**
  1. Query bounded batch (e.g., `take: 50`) of expired materials (`expiresAt <= now()`).
  2. Immediately set `visibility = HIDDEN` (prevents new downloads).
  3. Delete private object from R2/B2 and verify deletion (`HeadObject` returns 404).
  4. Only after verified object deletion, delete/minimize DB metadata row; on failure, increment `cleanupAttempts` and retry next run (idempotent, concurrency-safe).
  5. **Never** delete official `Syllabus`, `QuestionPaper`, or `RecruitmentDocument` records.
  6. Note that provider/CDN caches (if any) are avoided by serving private signed URLs with `Cache-Control: private, no-store`.

---

## 5. Owner Decisions Required Before Phase 12.2.7

1. **Storage Provider:** Approve **Cloudflare R2** (requires card/payment method on file for 10 GB free tier) vs **Backblaze B2** vs **deferring community uploads** to a moderated pilot.
2. **Malware Scanning:** Since ₹0 budget excludes paid AV APIs, approve **admin-moderated quarantine** (manual review before publish) vs deferring public downloads until an open-source ClamAV worker is available.
3. **Grace Window & Quotas:** Approve proposed `14-day` post-exam grace window, `10 MB` max file size, and `5 uploads / day` per user.
