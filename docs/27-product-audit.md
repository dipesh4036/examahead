# ExamAhead — Phase 10 Product & Functional Audit

**Date:** 09 Dec 2026  
**Scope:** Functional verification, data quality, UI/UX, and accessibility across all 43 App Router routes.

---

## 1. Functional Route Verification (`http://localhost:3100`)

All public and partially prerendered routes returned HTTP `200` with `0` runtime console errors and `0` uncaught page errors:

| Route | HTTP | Console Errors | Horizontal Overflow (6 Viewports) | Notes |
|---|---|---|---|---|
| `/` | 200 | 0 | None | Fixed missing `<h1>` (now `h1Count: 1`) |
| `/login` | 200 | 0 | None | Google OAuth provider active (`oidc`) |
| `/jobs` | 200 | 0 | None | Renders live DB recruitments (`14` rows) |
| `/jobs/[slug]` | 200 | 0 | None | Tested live DB slug (`jobDetailStatus: 200`) |
| `/updates` | 200 | 0 | None | Renders live DB updates (`12` rows) |
| `/updates/*` | 200 | 0 | None | Tested `/updates/admit-cards`, `/updates/corrigendum` |
| `/exams`, `/exams/calendar` | 200 | 0 | None | Honest empty states when `Exam`/`CalendarEvent` = 0 |
| `/preparation`, `/syllabus`, `/papers` | 200 | 0 | None | Honest empty states when `Syllabus`/`QuestionPaper` = 0 |
| `/design-system` | 200 | 0 | None | Forest & Brass reference playground |

### Functional Bugs Found & Fixed During Phase 10
1. **`PUT` vs `PATCH` mismatch on `/api/profile` (High):** `dashboard-context.tsx` called `fetch("/api/profile", { method: "PUT" })` while `/api/profile/route.ts` only exported `GET` and `PATCH`. Fixed `updateProfile` in `src/features/dashboard/context/dashboard-context.tsx` to send `PATCH` with the `profileUpdateSchema` payload.
2. **Missing `<h1>` on `/` (Medium, WCAG 2.2 AA):** Wrapped the workspace card heading on `src/app/page.tsx` in `<h1>`.

---

## 2. Live Data Coverage (Neon PostgreSQL)

Measured directly against `prisma` tables after live 5-source ingestion:

| Table | Row Count | Status |
|---|---|---|
| `RecruitingAuthority` | 5 | `OJAS`, `GPSC`, `GPSC_OJAS`, `GSSSB`, `GPSSB` |
| `Recruitment` | 14 | Live records (`NEEDS_REVIEW` / `PENDING`) |
| `RecruitmentUpdate` | 12 | Includes `1` corrigendum |
| `SourceDocument` / `ExtractionJob` | 1 / 1 | SHA-256 cached Gemini extraction |
| `VerificationIssue` | 1 | Open date-mismatch flag |
| `Vacancy`, `Salary`, `ImportantDate` | 0 | Populated once PDF extraction runs per recruitment |
| `Exam`, `CalendarEvent`, `Syllabus`, `QuestionPaper` | 0 | Honest empty states rendered; pending dedicated ingestion |

---

## 3. Data Quality & Extraction Reliability

- **Bounded Retries Added:** Updated `src/server/extraction/gemini-extractor.ts` with up to 2 exponential-backoff retries on transient HTTP `429` / `503` or timeout errors.
- **OJAS & GSSSB PDF Retrieval Investigation:**
  - **OJAS** (`AdvtList.aspx`) uses ASP.NET WebForms postbacks (`ddlDept=2, 112, 26`) returning structured advertisement rows (`Advt No`, `Title`, `ENDS ON`, `Fees`), but links to `Apply` postback forms rather than direct unauthenticated PDF URLs.
  - **GSSSB** (`SearchNotificationResult`) returns structured JSON (`advertisementNo`, `examName`, `publishDate`, `examtype`), while `/ViewFile` requires client-side AES-encrypted `docPath` tokens. Both are documented honestly; no bypass is attempted.
- **Verified Extraction Accuracy (15 genuine PDFs tested):**
  - GPSC `66/2026-27` Detailed Advertisement (494 KB): extracted `adNumber: "66/2026-27"`, `vacancies: 1`, `Pay matrix Level-12 (Rs.78800-209200/-)`, `fee: "100"`, `deadline: "2026-12-15"`, `evidence: "Page 1, 3, 5, 7"`.
  - GPSSB `07/2026-27` Junior Pharmacist Gujarati PDF (661 KB): extracted `vacancies: 334`, `deadline: "2026-11-30"`, and Gujarati digits normalized via `normalizeGujaratiText`.
