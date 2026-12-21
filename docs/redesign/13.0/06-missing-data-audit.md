# Phase 13.0 — Missing Detail Page Data Audit (Read-Only Diagnosis)

Traced: `Official source -> Parser (src/server/extraction/schema.ts, pipeline.ts) -> Database (prisma/schema.prisma) -> Repository (src/server/repositories/recruitment-repository.ts) -> UI (src/features/jobs/components/job-details-view.tsx)`.

| Field | Classification | Evidence & Root Cause |
|---|---|---|
| Advertisement number | `SOURCE_MISSING` / `PARSER_MISSING` | Stored in `Recruitment.adNumber`; missing only when portal listing omits it or PDF extraction is unavailable. |
| Published date | `SOURCE_MISSING` / `PARSER_MISSING` | `pipeline.ts:733` sets `publishedAtIso: item.publishedAtIso ?? null`; portals without listing dates stay `null` (honest provenance). |
| Application start & closing date | `SOURCE_MISSING` / `PARSER_MISSING` | Stored in `ImportantDate` (`application_open`, `application_close`); missing when HTML/PDF lacks dates or Gemini key is absent. |
| Vacancies (total) | `PARSER_MISSING` | `geminiExtractionSchema` (`schema.ts:19`) extracts `vacanciesTotal` -> persisted by `pipeline.ts:364-371`. |
| Category-wise vacancies (`general/ews/sebc/sc/st`, women/PwD/ESM) | `PARSER_MISSING` / `DATABASE_MISSING` | `Vacancy` table & `recruitment-repository.ts:411-412` support category counts, but `geminiExtractionSchema` (`schema.ts:19`) only extracts `vacanciesTotal`! |
| Qualification | `PARSER_MISSING` | Extracted as `qualificationSummary` (`schema.ts:14`); detailed degree/branch rules require PDF parsing. |
| Age limit & relaxation | `PARSER_MISSING` | `minAge`, `maxAgeGeneral`, `reservationNote` in `schema.ts:15-18`; category-wise relaxation years often missing when PDF isn't parsed. |
| Application fees (`generalFee`, `reservedFee`, `refundPolicy`) | `PARSER_MISSING` | `pipeline.ts:386` persists `generalFee`; `reservedFee` (`schema.ts:22`) and `refundPolicy` (`repository.ts:429`) fall back to defaults/null. |
| Salary / Pay scale (`fixedPayPeriod`, `regularPayScale`) | `PARSER_MISSING` | `schema.ts:20` only extracts `salaryDisplay`; `fixedPayPeriod` & `regularPayScale` (`repository.ts:423-424`) remain `null` unless manually curated. |
| Selection process | `PARSER_MISSING` | `schema.ts:27` extracts `selectionStages`; empty when PDF parsing is skipped/fails. |
| Exam dates | `SOURCE_MISSING` | Many initial recruitment notices announce exam dates later (`"To be announced"` in `job-details-view.tsx:115`). |
| Syllabus (`syllabusTopics`) | `DATABASE_MISSING` + `QUERY_MISSING` | `schema.ts:28` extracts `syllabusTopics`, but `pipeline.ts` does not persist them and `recruitment-repository.ts:471` hardcodes `syllabusTopics: []`! |
| Official notification PDF & Apply URL | `SOURCE_MISSING` / `OK` | `officialPdfUrl` (`pipeline.ts:698`) falls back to `listingUrl` when direct PDF URL is absent on portal HTML; `applyUrl` comes from portal listing. |
