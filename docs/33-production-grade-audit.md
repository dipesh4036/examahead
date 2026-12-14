# ExamAhead — Phase 10.3: Production-Grade Engineering Audit Report

**Repository:** `dipesh4036/examahead`  
**Baseline Commit:** `771d7c4c5878e93c8a44b33d14f224189097dac4`  
**Audit Date:** 2026-12-14  
**Budget:** ₹0 / month (Free-tier Neon PostgreSQL, Gemini API free tier, Vercel Hobby)

---

## 1. Executive Summary

Phase 10.3 addressed the remaining production-grade engineering gaps across data accuracy, legacy database auditing, atomic distributed locking, Gemini quota accounting, fail-closed DNS SSRF protection, distributed rate limiting, server-side pagination, and CI security enforcement.

All automated unit and database integration tests (`30 pass, 0 fail`, `93` assertions across `7` files), TypeScript typecheck (`0` errors), ESLint (`0` errors/warnings), Next.js production build (`43/43` routes), and Playwright production verification (`12` routes, `0` console/page errors, `0` horizontal overflow, `0` accessibility issues) passed after final edits.

---

## 2. Implemented Fixes by Requirement

### 2.1 Data Accuracy & Field-Level Evidence (P0)
- **Independent Age Cutoff (`ageCutoffDateIso`):**
  - Added `ageCutoffDateIso` (`String?`) and `languageReq` (`String?`) to `EligibilityRule` in `prisma/schema.prisma` (migration `0004_phase10_3_production_grade`).
  - Added `ageCutoffDateIso` to `EXTRACTION_SCHEMA_VERSION = "v2"` in `src/server/extraction/schema.ts` and `GEMINI_RESPONSE_SCHEMA` in `src/server/extraction/gemini-extractor.ts`.
  - Removed the `appClose.dateIso` fallback from eligibility `cutoffDateIso` in `src/server/repositories/recruitment-repository.ts` (`ageCutoffDateIso ?? cutoffDateIso ?? null`).
- **Field-Level Evidence (`fieldEvidenceJson`) & Verification Discipline:**
  - Added `fieldEvidenceJson Json?` to `Recruitment` in `prisma/schema.prisma` and `FieldEvidenceEntry[]` to `src/server/validation/cross-check.ts`.
  - HTML+PDF corroborated deadlines are marked `"verified"` in `fieldEvidence`, while AI-only extracted fields are marked `"extracted"` / `"needs_review"`.
  - Record-level status for AI extraction remains `"NEEDS_REVIEW"` rather than `"VERIFIED"`.
- **Asia/Kolkata Timezone Status & Corrigendum History:**
  - Added `deriveIstRecruitmentStatus` in `src/server/repositories/recruitment-repository.ts` using `Asia/Kolkata` timezone.
  - Added `revisionHistoryJson Json?` to `RecruitmentUpdate` in `prisma/schema.prisma`.

### 2.2 Legacy Database Reconciliation Dry-Run (P0)
- Executed a non-destructive dry-run audit against Neon PostgreSQL (`neondb`):
  - **Pre-10.1 legacy rows (`legacyDefaultsCount`):** `14`
  - **Legacy OJAS portal rows (`legacyOjasPortalRowsCount`):** `8`
  - **Foreign-key protected legacy rows (`legacyFkProtectedCount`):** `0`
- **Action Taken:** Zero destructive deletions or merges executed; awaiting explicit owner approval before running any cleanup or merge script.

### 2.3 Atomic PostgreSQL Ingestion Lease (P0)
- Replaced the read-then-upsert lease pattern in `src/server/ingestion/pipeline.ts` with atomic conditional PostgreSQL SQL:
  ```sql
  INSERT INTO "IngestionLock" ...
  ON CONFLICT ("id") DO UPDATE ...
  WHERE "IngestionLock"."expiresAt" < NOW()
  RETURNING "owner"
  ```
- Exported `acquireIngestionLease`, `renewIngestionLease`, `verifyIngestionLeaseOwner`, and `releaseIngestionLease`.
- Verified lease ownership before publishing records.
- Verified with a live Neon PostgreSQL concurrent acquisition test (`allows only one concurrent worker to acquire the atomic PostgreSQL lease`).

### 2.4 Gemini Quota Accounting & Persistent Retry Queue (P0)
- Added `ApiRateLimitBucket` model in `prisma/schema.prisma` (`key`, `count`, `resetAt`) and `schemaVersion` (`@default("v1")`) + index on `ExtractionJob`.
- Implemented `reserveGeminiQuotaAtomic(200)` in `src/server/extraction/gemini-extractor.ts`, reserving quota atomically in PostgreSQL before each API request attempt (counting retries and failures).
- Cached extractions by `(sha256, model, schemaVersion)` so cached hits do not consume API quota.
- Paid fallback remains disabled (`₹0` budget).

### 2.5 Live Data Coverage (P0)
- Executed `runIngestionBatch` across all 5 Priority 1 Gujarat portals (`OJAS`, `GPSC`, `GPSC_OJAS`, `GSSSB`, `GPSSB`):
  - `sourcesAttempted`: `5`
  - `sourcesSucceeded`: `5`
  - `recordsDiscovered`: `30`
  - `recordsStored`: `30`
  - `pdfsExtracted`: `2`
  - `errors`: `[]`
- Synced `4` genuine GPSC `QuestionPaper` PDFs.
- **Live Neon DB Counts:**
  - `recruitments`: `27`
  - `updates`: `22`
  - `exams`: `4`
  - `questionPapers`: `4`
  - `calendarEvents`: `10`
  - `extractionJobs`: `3`
  - `syllabi`: `0` (honest empty state rendered; `gpsc.gujarat.gov.in` homepage lacked matching `Exam Syllabus` + `.pdf` pairs during sync)

### 2.6 Security Hardening & CI Enforcement (P0)
- **Fail-Closed DNS SSRF Guard:** Updated `downloadOfficialPdfSafely` in `src/server/sources/http-client.ts` to resolve hostnames via `node:dns/promises` `lookup(host, { all: true })` (with injectable `dnsLookup` for unit tests) and fail closed if DNS throws, returns `[]`, or resolves to any private/internal IP.
- **Distributed Rate Limiting:** Added `checkDistributedRateLimit` backed by `ApiRateLimitBucket` in `src/lib/rate-limit.ts` and wired it into all 8 API mutation routes (`/api/onboarding`, `/api/profile`, `/api/workspace/*`, `/api/admin/data-health`).
- **CI Dependency Audit:** Updated `.github/workflows/ci.yml` to remove `continue-on-error: true` and enforce `npm audit --audit-level=critical`.

### 2.7 Frontend & Code Quality (P0/P1)
- Wired `searchParams` (`q`, `auth`, `page`) in `src/app/(dashboard)/jobs/page.tsx` and `src/features/jobs/components/job-discovery-view.tsx` to `listFrontendRecruitmentsPaginated()` with `serverTotal`.
- Eliminated the remaining `any` type in `src/server/repositories/recruitment-repository.ts` (`UpdateWithRelations`).

---

## 3. Verification Results

### 3.1 Automated Tests & Coverage (`bun test --coverage`)
Executed after final edits: **30 pass, 0 fail, 93 `expect()` calls across 7 files**.

| Module | % Funcs | % Lines |
|---|---:|---:|
| `src/features/eligibility/engine.ts` | 100.00% | 97.54% |
| `src/features/onboarding/schema.ts` | 100.00% | 100.00% |
| `src/lib/db.ts` | 100.00% | 100.00% |
| `src/server/extraction/schema.ts` | 100.00% | 100.00% |
| `src/server/validation/cross-check.ts` | 100.00% | 91.24% |
| `src/lib/security.ts` | 100.00% | 87.30% |
| `src/server/sources/http-client.ts` | 83.33% | 40.38% |
| `src/server/ingestion/pipeline.ts` | 72.73% | 12.91% |
| `src/lib/env.ts` | 50.00% | 58.82% |
| `src/lib/rate-limit.ts` | 50.00% | 46.55% |
| `src/server/extraction/gemini-extractor.ts` | 25.00% | 12.23% |
| `src/server/sources/adapters.ts` | 9.09% | 18.69% |
| **All files** | **74.18%** | **63.80%** |

### 3.2 Typecheck, Lint & Production Build
- `tsc --noEmit`: `0` errors
- `eslint`: `0` errors, `0` warnings
- `next build`: `43/43` routes built cleanly

### 3.3 Playwright Production Audit (`http://localhost:3100`)
- **Routes Tested (12 routes + job detail):** All returned HTTP `200` (`jobDetailStatus: 200`).
- **Console & Page Errors:** `consoleErrors: []`, `pageErrors: []`.
- **Layout & Accessibility:** `overflowIssues: []`, `a11yIssues: []`.
- **Security Headers Verified:** `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, and `Strict-Transport-Security`.
- **Lab Performance Timings:** TTFB `3–63 ms`, FCP `48–376 ms`, Load `48–952 ms`.

---

## 4. Remaining Limitations

1. **Interactive Google OAuth & Authenticated Workspace E2E:** Requires manual owner sign-in with Google Cloud OAuth credentials in a live browser session.
2. **Legacy Database Cleanup (`14` rows):** Dry-run audit completed; destructive cleanup/merging is intentionally deferred pending explicit owner approval.
3. **Syllabus Records (`0` rows):** `gpsc.gujarat.gov.in` homepage did not expose matching `Exam Syllabus` + `.pdf` pairs during live sync; honest empty state is rendered.
4. **Module-Level Coverage:** While critical validation, schema, and eligibility modules exceed 91–100% line coverage, network-heavy adapter/extractor modules (`adapters.ts`, `gemini-extractor.ts`, `pipeline.ts`) have lower unit coverage (`12–19%`) and rely on live/integration runs.
