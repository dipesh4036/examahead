# ExamAhead — Phase 10.2 Engineering Excellence Report

**Baseline Commit:** `bfee03ac211e3d92a46c297f408edfa749b97e72`  
**Date:** 14 Dec 2026  

---

## 1. Findings & Remediations by Severity

### Critical / High (P0)
1. **GitHub Actions CI TypeScript Failure (`LayoutProps`):**
   - *Problem:* `src/app/layout.tsx(18,50): error TS2304: Cannot find name 'LayoutProps'` failed in CI because `next typegen` was not run before `tsc --noEmit`.
   - *Fix:* Added `bunx next typegen` to `.github/workflows/ci.yml` prior to `bunx tsc --noEmit`.
2. **Incorrect Prisma Schema Defaults:**
   - *Problem:* `Recruitment` defaulted `jobClass` to `3`, `employmentType` to `"permanent"`, `status` to `"open"`; `EligibilityRule` defaulted `reservedRelaxation` to `5` and `domicileRequired` to `true`, and required `educationSummary`.
   - *Fix:* Applied non-destructive migration `0003_phase10_2_db_integrity_and_leases` making these columns nullable without fabricated defaults, adding `publishedAtIso` on `Recruitment`, adding `categoryRelaxationJson`, `maxAgeCap`, `allowedGenders` on `EligibilityRule`, and adding `@@index([verificationState, updatedAt])`.
   - *Existing DB Audit:* Inspected all `14` pre-existing `Recruitment` rows in Neon PostgreSQL (`OJAS`, `GPSC_OJAS`, `GSSSB`, `GPSSB`). Legacy rows created before `10.1`/`10.2` retain old defaults (`jobClass: 3`, `employmentType: "permanent"`) and cross-portal entries (`OJAS` `GSSSB/202627/470` vs `GSSSB` `470/202627`); **no destructive cleanup was executed** pending owner approval.
3. **GSSSB Publication Date vs Deadline Confusion:**
   - *Problem:* `gsssbAdapter` mapped `r.publishDate` into `htmlDeadlineText`, causing publication dates to be treated as application deadlines.
   - *Fix:* Added `publishedAtIso` to `RawDiscoveredItem` (`src/server/sources/types.ts`), moved GSSSB `r.publishDate` to `publishedAtIso` (`htmlDeadlineText: null`), and persisted `publishedAtIso` on `Recruitment`.
4. **Full Eligibility Rule Pass-Through:**
   - *Problem:* `recruitment-repository.ts` omitted `categoryRelaxationJson`, `maxAgeCap`, `allowedGenders`, and `physicalMedicalReq` when calling `evaluateCandidateEligibility()`.
   - *Fix:* Passed all DB `EligibilityRule` fields directly into `evaluateCandidateEligibility()`.
5. **Pooled-Connection Advisory Lock Risk & Quota Accounting:**
   - *Problem:* Session-level `pg_try_advisory_lock` is unsafe over PgBouncer transaction pooling; failed Gemini calls did not record `ExtractionJob` failures or count against a global daily budget.
   - *Fix:* Added DB-backed `IngestionLock` lease (`acquireIngestionLease` / `releaseIngestionLease` in `prisma.$transaction`), `attempts`/`nextRetryAt`/`errorMessage` on `ExtractionJob`, and a 24-hour global `ExtractionJob` cap (`200`/day).
6. **DNS Rebinding SSRF Guard:**
   - *Fix:* Added `node:dns/promises` `lookup()` IP validation inside `downloadOfficialPdfSafely()` (`src/server/sources/http-client.ts`) blocking private/loopback/link-local resolved IPs prior to HTTP requests.

### Medium (P1)
7. **Workspace Error Feedback & Architecture:**
   - *Fix:* Extracted `src/features/dashboard/context/workspace-api.ts` (`EMPTY_PROFILE`, `EMPTY_NOTIFICATION_PREFS`, `fetchAuthenticatedWorkspace`) reducing `dashboard-context.tsx` by >200 lines, and added `workspaceError` + `role="alert"` dismissible error banner on failed optimistic mutations.
8. **Server-Side Recruitment Pagination:**
   - *Fix:* Added `listFrontendRecruitmentsPaginated({ candidateInput, authorityCode, search, page, pageSize })` in `src/server/repositories/recruitment-repository.ts` using SQL `skip`, `take`, and `count`.

---

## 2. Database Migration Results
- `prisma/migrations/0003_phase10_2_db_integrity_and_leases/migration.sql` applied cleanly to Neon (`neondb`) via `prisma migrate deploy` (`All migrations have been successfully applied`).

---

## 3. Test Coverage & Verification (`bun test --coverage`)

| File | % Funcs | % Lines |
|---|---|---|
| `src/features/eligibility/engine.ts` | `100.00%` | `97.54%` |
| `src/features/onboarding/schema.ts` | `100.00%` | `100.00%` |
| `src/server/extraction/schema.ts` | `100.00%` | `100.00%` |
| `src/lib/rate-limit.ts` | `100.00%` | `92.59%` |
| `src/server/validation/cross-check.ts` | `100.00%` | `89.62%` |
| `src/lib/security.ts` | `100.00%` | `87.30%` |

- `bun test`: **26 pass, 0 fail** (`80` assertions across 6 files).
- `bunx prisma generate` + `bunx next typegen` + `bunx tsc --noEmit`: **0 errors**.
- `bun run lint`: **0 errors, 0 warnings**.
- `bun run build`: **Passed (`43/43` routes)**.

---

## 4. Remaining Limitations
1. **Interactive Google OAuth Browser Flow:** Requires manual sign-in by the repository owner using Google Cloud OAuth credentials.
2. **Legacy Neon Rows:** 14 pre-10.1 rows in Neon retain old defaults/cross-portal duplicates until approved for reconciliation/cleanup.
3. **Syllabus/Exam Hub Ingestion:** `Exam`, `Syllabus`, and `QuestionPaper` tables currently contain `0` rows; honest empty states are rendered.
