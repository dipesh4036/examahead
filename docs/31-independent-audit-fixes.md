# ExamAhead — Phase 10.1 Independent Audit Fixes

**Audit Baseline Commit:** `7efcfb2c488723f2e4a2df2b35a895f6faf0cfb2`  
**Date:** 14 Dec 2026

---

## 1. Recruitment Data Accuracy (P0)

- **Original Problem:** `pipeline.ts` passed `null` instead of the HTML listing deadline into `validateExtractedRecruitment()`; `recruitment-repository.ts` substituted fabricated defaults (`18–35` yrs, `+5 yrs` relaxation, `Class 3`, `permanent`, `graduate`, `0` vacancies/salary, `updatedAt` as deadline); and `cross-check.ts` allowed `VERIFIED` without validating calendar dates or age ranges.
- **Modified Files:** `src/server/ingestion/pipeline.ts`, `src/server/validation/cross-check.ts`, `src/server/extraction/schema.ts`, `src/server/repositories/recruitment-repository.ts`, `src/features/jobs/types.ts`, `src/features/jobs/components/job-listing-card.tsx`, `src/features/jobs/components/job-details-view.tsx`, `src/features/jobs/components/sticky-apply-summary.tsx`, `src/features/preparation/components/exam-hub-view.tsx`.
- **Implemented Fix:** Passed normalized `htmlDeadlineIso` into `validateExtractedRecruitment()`; enforced calendar/age/evidence validation in `cross-check.ts`; persisted `ApplicationFee` and `ImportantDate` rows inside `prisma.$transaction`; removed all fabricated defaults in `recruitment-repository.ts` and `types.ts` (unknown values remain `null` and render as `"Not announced"` / `"Not published"`).
- **Regression Test:** `src/server/__tests__/phase10-1-regressions.test.ts` (calendar date & age inversion checks), `src/server/__tests__/security-and-rate-limit.test.ts`.
- **Verification Result:** `bun test` (`23/23` pass), `tsc --noEmit` (`0` errors), Playwright `/jobs` & `/jobs/[slug]` (`200`, `0` errors).
- **Remaining Limitation:** Existing Neon DB rows ingested prior to `10.1` keep their prior `PENDING`/`NEEDS_REVIEW` state until the next `sync-sources` batch or manual admin review.

---

## 2. Deduplication & Corrigendum (P0)

- **Original Problem:** `pipeline.ts` keyed `authority` by `adapter.code` (`OJAS`, `GPSC_OJAS`) instead of `item.authorityCode`, causing cross-portal duplicates across `OJAS`, `GSSSB`, `GPSC`, and `GPSC_OJAS`. Gujarati-only titles could produce empty slugs, and distinct updates sharing an adNumber needed separation.
- **Modified Files:** `src/server/ingestion/pipeline.ts`.
- **Implemented Fix:** Added `normalizeAdNumber()` (`GPSC/202627/66` -> `66/2026-27`, `GSSSB/202627/469` -> `469/2026-27`, `03/2026-27` -> `3/2026-27`); resolved `RecruitingAuthority` by `item.authorityCode`; added SHA-256 hash fallback in `toSlug()` for non-ASCII titles; kept updates/corrigenda distinct by `(authorityCode, kind, adNumber, pdfUrl/titleHash)` and linked them to `recruitmentId` when present.
- **Regression Test:** `src/server/__tests__/phase10-1-regressions.test.ts` (`normalizes cross-portal ad numbers and keeps distinct updates separate`).
- **Verification Result:** Passed in `bun test`; no destructive DB cleanup was performed.
- **Remaining Limitation:** None in code; pre-existing Neon rows should be audited before any manual deduplication cleanup.

---

## 3. Eligibility Engine (P0)

- **Original Problem:** Reserved categories assumed uniform `+5` year relaxation; missing `domicileRequired` / `requiredQualification` rules defaulted to `true` / `graduate`; gender and physical/medical standards were not evaluated.
- **Modified Files:** `src/features/eligibility/types.ts`, `src/features/eligibility/engine.ts`, `src/server/repositories/recruitment-repository.ts`.
- **Implemented Fix:** Added `categoryRelaxationYears`, `maxAgeCap`, `allowedGenders`, `physicalMedicalReq`, and nullable `domicileRequired`; missing/ambiguous rules return `needs_verification` instead of guessing.
- **Regression Test:** `src/server/__tests__/phase10-1-regressions.test.ts` & `src/server/__tests__/eligibility-and-auth.test.ts`.
- **Verification Result:** All eligibility boundary and negative-case tests pass (`bun test`).
- **Remaining Limitation:** Degree equivalence rules still require official notification PDF verification when stream wording differs.

---

## 4. Authentication & Security (P0)

- **Original Problem:** `src/auth.ts` had a hardcoded fallback `AUTH_SECRET`; `sanitizeCallbackUrl` needed URL-parser + backslash checks; PDF downloads needed redirect-by-redirect SSRF validation, private IP blocking, streaming byte limits, and `%PDF-` magic checks; mutation endpoints needed CSRF origin checks and payload size limits.
- **Modified Files:** `src/auth.ts`, `src/lib/security.ts`, `src/server/sources/http-client.ts`, `next.config.ts`, `src/app/api/onboarding/route.ts`, `src/app/api/profile/route.ts`, `src/app/api/workspace/*/route.ts`, `src/app/api/admin/data-health/route.ts`.
- **Implemented Fix:** Removed hardcoded secret fallback; rewrote `sanitizeCallbackUrl` using `new URL(...)` + backslash/control-char rejection; added `enforceSameOrigin()` and `readJsonWithLimit()`; added `downloadOfficialPdfSafely()` with per-redirect `isAllowedOfficialUrl()`, private IPv4/IPv6 blocking, streaming 4 MB cap, `Content-Type` and `%PDF-` signature validation; added `Content-Security-Policy` in `next.config.ts`.
- **Regression Test:** `src/server/__tests__/phase10-1-regressions.test.ts` & `src/server/__tests__/security-and-rate-limit.test.ts`.
- **Verification Result:** Passed `bun test`, `next build`, and live header verification on `http://localhost:3100`.
- **Remaining Limitation:** Interactive Google OAuth login with a live Google account requires manual browser completion by the repository owner.

---

## 5. Workspace Persistence (P0)

- **Original Problem:** `updateProfile` sent string arrays instead of `workExperienceEntrySchema`/`certificationEntrySchema` objects; failed optimistic updates did not roll back; `toggleApplied` left temporary `app-*` IDs and placeholder `"GPSC"` metadata; logout did not clear private React state.
- **Modified Files:** `src/features/dashboard/context/dashboard-context.tsx`, `src/app/api/workspace/applications/route.ts`.
- **Implemented Fix:** Aligned `updateProfile` payload with `profileUpdateSchema`; returned `recruitment` metadata from `GET /api/workspace/applications`; guarded all mutations on `sessionStatus === "authenticated"`; added `AbortController` + rollback on failed `fetch` + DB ID replacement after `POST`; cleared private state on `unauthenticated`; deduplicated concurrent bookmark clicks via `pendingBookmarksRef`.
- **Regression Test:** Verified via `tsc --noEmit`, `eslint`, and `next build`.
- **Verification Result:** `0` TS errors, `0` ESLint errors/warnings.
- **Remaining Limitation:** Authenticated browser logout/login persistence test awaits interactive Google OAuth session.

---

## 6 & 7. Ingestion Reliability, Frontend & Performance (P1)

- **Original Problem:** Ingestion lacked an atomic distributed lock (`pg_try_advisory_lock`), `Retry-After` handling, and per-item isolation; expired jobs could appear in `closing_soon` / deadline filters; `null` salary/vacancies skewed filters; `row: any` was used in `recruitment-repository.ts`.
- **Modified Files:** `src/server/ingestion/pipeline.ts`, `src/server/extraction/gemini-extractor.ts`, `src/features/jobs/utils/filter-jobs.ts`, `src/server/repositories/recruitment-repository.ts`, `src/app/page.tsx`.
- **Implemented Fix:** Added `pg_try_advisory_lock` + `finally` unlock, `Retry-After` header support, cached-extraction budget exemption, and per-item `try/catch`; excluded expired jobs (`daysRemaining < 0`) and `null` salary bands from matching filters; replaced `row: any` with `Prisma.RecruitmentGetPayload`; fixed `<h1>` hydration mismatch on `/`.
- **Verification Result:** `bun test` (`23/23`), `tsc --noEmit`, `eslint`, `next build` (`43/43` routes), Playwright (`0` console errors, `0` page errors, `0` overflow across 12 routes x 6 viewports).

---

## 8. CI & Final Verification

- **Added:** `.github/workflows/ci.yml` (`bun install --frozen-lockfile`, `prisma generate`, `bun test`, `tsc --noEmit`, `eslint`, `next build`, `audit-ci`).
