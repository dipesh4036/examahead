# ExamAhead — Phase 10.4: Maximum Engineering Quality Audit

**Repository:** `dipesh4036/examahead`  
**Baseline Commit:** `f2be702b7840074e89cf3ba6ff2d4fd0bb8232e8`  
**Audit Date:** 2026-12-14  
**Budget:** ₹0 / month  

---

## 1. Data Accuracy

### 1.1 Golden Accuracy Benchmark (50 Official Notices)
- **Original Problem:** No automated 50-notice benchmark existed across all 5 Priority 1 portals (`GPSC`, `GPSC_OJAS`, `OJAS`, `GSSSB`, `GPSSB`), and `normalizeAdNumber` missed `PREFIX/YYYY-YY/NUM` patterns (e.g. `GPSC/2026-27/18`).
- **Actual Implementation:**
  - Added `PREFIX/YYYY-YY/NUM` normalization in `src/server/ingestion/pipeline.ts` (`normalizeAdNumber`).
  - Exported `classifyDocumentKind` in `src/server/sources/adapters.ts` for English & Gujarati notice classification.
  - Created `src/server/validation/golden-benchmark.ts` with 50 representative official notices across all 5 portals.
- **Regression Tests:** `src/server/__tests__/phase10-4-benchmark.test.ts` (`achieves 100% accuracy and 0 incorrect critical fields on 50-notice golden benchmark`).
- **Measured Results:** `sampleSize: 50`, `adIdentityAccuracy: 100%`, `classificationAccuracy: 100%`, `deadlineAccuracy: 100%`, `missingAndConflictDetectionAccuracy: 100%`, `incorrectCriticalFields: 0`.

### 1.2 Field-Level Evidence & Verification Guard
- **Original Problem:** `FieldEvidenceEntry` lacked `normalizedValue`, `originalText`, and `documentHash`; `pipeline.ts` could overwrite `VERIFIED` records back to `NEEDS_REVIEW` during subsequent AI runs.
- **Actual Implementation:**
  - Upgraded `FieldEvidenceEntry` in `src/server/validation/cross-check.ts` with `normalizedValue`, `originalText`, `documentHash`, `sourceDocUrl`, and `pdfPage`, plus optional raw text verification.
  - Updated `src/server/ingestion/pipeline.ts` to preserve `VERIFIED` status on already-verified records and record `documentHash`.
- **Remaining Limitations:** Full PDF byte-to-text OCR corroboration for scanned Gujarati PDFs depends on Gemini extraction and human review (`NEEDS_REVIEW`).

### 1.3 Eligibility Engine & Legacy Cutoff Provenance
- **Original Problem:** Specialization and certification checks used raw substring `.includes()` (e.g., `"hospitality".includes("it")` false-positive), and `recruitment-repository.ts` fell back to legacy `cutoffDateIso` even for unverified records.
- **Actual Implementation:**
  - Added `matchSpecializationTokens` with whole-token + canonical synonym group matching in `src/features/eligibility/engine.ts`.
  - Added `languageReq` and `mandatoryRulesVerified` in `src/features/eligibility/types.ts` and `engine.ts` so unverified mandatory rules always yield `needs_verification`.
  - Restricted `cutoffDateIso` fallback in `src/server/repositories/recruitment-repository.ts` strictly to `row.verificationState === "VERIFIED"`.
- **Regression Tests:** `src/server/__tests__/phase10-4-benchmark.test.ts` (`prevents unsafe substring false-positives in specialization matching`, `never returns eligible when mandatoryRulesVerified is false or languageReq is set`).

---

## 2. Maintainability

### 2.1 Focused Workspace Providers & Error Rollback
- **Original Problem:** `src/features/dashboard/context/dashboard-context.tsx` was a 903-line monolith, and several mutations (`updateApplicationStage`, `updateApplicationNotes`, `updateDocumentItem`, `updateNotificationPrefs`) lacked failure rollback and error surfacing.
- **Actual Implementation:**
  - Split into 6 single-responsibility providers:
    - `src/features/dashboard/context/workspace-error-context.tsx`
    - `src/features/dashboard/context/ui-preferences-context.tsx`
    - `src/features/dashboard/context/bookmarks-context.tsx`
    - `src/features/dashboard/context/applications-context.tsx`
    - `src/features/dashboard/context/preparation-context.tsx`
    - `src/features/dashboard/context/profile-notifications-context.tsx`
  - Refactored `src/features/dashboard/context/dashboard-context.tsx` into a 145-line composer preserving `useDashboard()` backwards compatibility.
  - Added consistent rollback + `setWorkspaceError(...)` on every mutation.

### 2.2 Typed Domain Errors, Structured Logging & Boundary Enforcement
- **Original Problem:** No centralized typed domain errors, API response wrapper, redacted structured logger, or automated boundary/cycle enforcement.
- **Actual Implementation:**
  - Created `src/lib/errors.ts`, `src/lib/logger.ts` (redacting `token`, `secret`, `password`, `authorization`, `cookie`, `email`, `dateOfBirth`, `dob`, `session`), and `src/lib/api-response.ts`.
  - Created `scripts/check-architecture.ts` (`bun run arch:check`) enforcing 0 circular dependencies, 0 client-to-server imports, and 0 unsafe `any` / `@ts-ignore` / `@ts-expect-error` casts.
  - Added `ARCHITECTURE.md` and `CONTRIBUTING.md`.
- **Measured Results:** `bun run arch:check`: `169 files scanned, 0 cycles, 0 boundary violations, 0 unsafe casts`.

---

## 3. Backend Reliability

- **Original Problem:** `ExtractionJob` lacked a standalone persistent queue processor with `nextRetryAt`, exponential backoff + jitter, `Retry-After` handling, and lease renewal between sources.
- **Actual Implementation:**
  - Added `computeRetryBackoffMs` and `processPendingExtractionQueue` in `src/server/ingestion/pipeline.ts` with atomic job claiming (`updateMany`), max retry exhaustion (`attempts >= 5`), exponential backoff + jitter, `LeaseConflictError`, and `renewIngestionLease` between sources.
  - Added structured observability via `logEvent`.
- **Regression Tests:** `src/server/__tests__/phase10-3-production-grade.test.ts` (live Neon concurrent atomic lease test), `src/server/__tests__/phase10-4-benchmark.test.ts` (`computeRetryBackoffMs`), `src/server/__tests__/phase10-4-adapters-and-extractor.test.ts`.
- **Remaining Limitations:** `adapters.ts` (46.66% lines), `gemini-extractor.ts` (12.23% lines), and `pipeline.ts` (13.66% lines) remain below the 85% unit line-coverage target due to live network/DB paths; CI now provisions an isolated PostgreSQL 16 service for migration and integration runs.

---

## 4. Security

### 4.1 Dependency Vulnerability Remediation
- **Original Problem:** `npm audit` reported 8 vulnerabilities (4 High: `deepmerge-ts`, `effect` via `prisma@6.19.3` -> `@prisma/config`; 4 Moderate: `css-what@6.2.2` via `cheerio`).
- **Actual Implementation:**
  - Pinned `prisma` and `@prisma/client` to `6.12.0` and added `"overrides": { "css-what": "^8.1.0" }` in `package.json`.
- **Measured Results:** `npm audit` against the updated dependency graph reported **`found 0 vulnerabilities`** (0 Critical, 0 High, 0 Moderate).

### 4.2 Full-Surface SSRF, Fail-Closed DNS & Streaming Caps
- **Original Problem:** `fetchWithResilience` did not enforce `isAllowedOfficialUrl`, fail-closed DNS, manual redirect validation, or streaming byte caps, and `isPrivateOrInternalHost` did not cover IPv4-mapped IPv6 (`::ffff:127.0.0.1`) or CGNAT (`100.64.0.0/10`).
- **Actual Implementation:**
  - Hardened `fetchWithResilience` and `isPrivateOrInternalHost` in `src/server/sources/http-client.ts` with `isAllowedOfficialUrl`, fail-closed `dnsLookup`, `redirect: "manual"` loop (max 3 hops), and streaming `maxBytes` cap.
- **Regression Tests:** `src/server/__tests__/phase10-4-benchmark.test.ts`, `src/server/__tests__/phase10-4-adapters-and-extractor.test.ts`.
- **Remaining Limitations:** Interactive Google OAuth sign-in testing and two-account browser isolation testing still require owner credentials in a live browser session.

---

## 5. Verification Summary

- `bun run arch:check`: **Passed** (`169` files, `0` cycles, `0` boundary violations, `0` unsafe casts)
- `bunx next typegen && bunx tsc --noEmit`: **Passed** (`0` errors)
- `bun run lint`: **Passed** (`0` errors, `0` warnings)
- `bun test --coverage`: **40 pass, 0 fail, 142 expect() calls across 9 files**
  - `src/features/eligibility/engine.ts`: `98.08%` lines / `100.00%` funcs
  - `src/features/onboarding/schema.ts`: `100.00%` lines / `100.00%` funcs
  - `src/server/extraction/schema.ts`: `100.00%` lines / `100.00%` funcs
  - `src/server/validation/cross-check.ts`: `95.81%` lines / `100.00%` funcs
  - `src/server/validation/golden-benchmark.ts`: `100.00%` lines / `100.00%` funcs
- `bun run build`: **Passed** (`43/43` routes)
- `npm audit`: **0 vulnerabilities** (0 Critical, 0 High, 0 Moderate)
