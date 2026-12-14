# ExamAhead Architecture

ExamAhead is a Gujarat Government Exam Companion built with Next.js 16 (App Router), TypeScript, Tailwind CSS v4, Prisma ORM (Neon PostgreSQL), Auth.js v5 (Google OAuth), and Gemini Free-Tier PDF extraction.

---

## 1. Directory & Boundary Rules

Automated enforcement runs via `bun run arch:check` (`scripts/check-architecture.ts`) and in GitHub Actions CI:

- **`src/app/`**: Next.js App Router pages, layouts, and API route handlers (`src/app/api/**`).
- **`src/features/`**: Domain UI components, client hooks, and focused workspace context providers (`ui-preferences-context.tsx`, `bookmarks-context.tsx`, `applications-context.tsx`, `preparation-context.tsx`, `profile-notifications-context.tsx`, composed by `dashboard-context.tsx`).
  - Client components (`"use client"`) **must never** import `@/server/*`, `@/lib/db`, `@/lib/dal`, `@/auth`, `next/headers`, or `@prisma/client`.
- **`src/server/`**: Server-only ingestion, extraction, validation, source adapters, and database repositories:
  - `src/server/sources/`: Independent Gujarat portal adapters (`OJAS`, `GPSC`, `GPSC_OJAS`, `GSSSB`, `GPSSB`, Priority 2 portals) and SSRF-safe `http-client.ts`.
  - `src/server/extraction/`: Gemini PDF structured extraction (`gemini-extractor.ts`) and Zod schema (`schema.ts`, `EXTRACTION_SCHEMA_VERSION = "v2"`).
  - `src/server/validation/`: HTML-vs-PDF cross-checking, `FieldEvidenceEntry` provenance (`cross-check.ts`), and 50-notice `golden-benchmark.ts`.
  - `src/server/ingestion/`: Staged pipeline (`pipeline.ts`) with atomic PostgreSQL `IngestionLock` lease acquisition/renewal/verification and persistent `ExtractionJob` retry queue.
  - `src/server/repositories/`: Typed Prisma data access (`recruitment-repository.ts`).
- **`src/lib/`**: Shared cross-cutting utilities (`errors.ts`, `logger.ts`, `api-response.ts`, `security.ts`, `rate-limit.ts`, `dal.ts`, `db.ts`, `env.ts`).

---

## 2. Data Accuracy & Provenance Model

- **No Fabricated Defaults:** Unknown dates, vacancies, salaries, fees, and age limits are preserved as `null`.
- **Field-Level Evidence (`fieldEvidenceJson`):** Every extracted critical field records `{ field, value, normalizedValue, originalText, sourceDocUrl, documentHash, pdfPage, status }`.
- **Verification Discipline:** AI-extracted records default to `NEEDS_REVIEW` and never overwrite already `VERIFIED` records. HTML+PDF corroborated deadlines are marked `"verified"` at the field level.
- **Eligibility Engine (`src/features/eligibility/engine.ts`):** Deterministic evaluator with token-boundary specialization matching (`matchSpecializationTokens`), category-specific age relaxation, `maxAgeCap`, gender, domicile, and provenance guards (`mandatoryRulesVerified === false` forces `needs_verification`).

---

## 3. Security Model

- **SSRF & DNS Rebinding Protection:** Both `fetchWithResilience` and `downloadOfficialPdfSafely` enforce `isAllowedOfficialUrl` (HTTPS `.gov.in` / `.nic.in` / explicit allowlist), fail-closed DNS resolution rejecting private/loopback/CGNAT/IPv4-mapped IPv6 addresses, manual redirect validation (max 3 hops), timeouts, and streaming byte caps.
- **Auth & Authorization:** Auth.js v5 with database sessions, fail-closed production secret/env validation, same-origin CSRF checks, strict callback URL sanitization, and user-scoped DAL queries.
- **Rate Limiting:** PostgreSQL-backed distributed rate limiting (`ApiRateLimitBucket`) across all mutation endpoints and atomic Gemini quota reservation (`reserveGeminiQuotaAtomic`).
