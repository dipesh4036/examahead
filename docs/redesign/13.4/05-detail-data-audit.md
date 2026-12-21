# Phase 13.4 — Detail Data Audit (77 Real DB Records)

Audited all `77` real records in PostgreSQL (`GPSC: 15`, `GPSC_OJAS: 4`, `GSSSB: 19`, `GPSSB: 9`, `SEB: 13`, `GHC: 9`, `GPRB: 4`, `OJAS: 4`):
- `adNumber`: `77/77` (`100%`)
- `sourceUrl`: `77/77` (`100%`)
- `officialPdf` (`documents.kind = notification`): `38/77` (`49.4%`)
- `publishedAtIso`: `16/77` (`20.8%`)
- `appClose`: `15/77` (`19.5%`)
- `jobClass` & `employmentType`: `14/77` (`18.2%`)
- `examDate`: `3/77` (`3.9%`), `appStart`: `2/77` (`2.6%`), `feeDate`: `1/77` (`1.3%`)
- `vacancyTotal` & `educationSummary`: `1/77` (`1.3%`)
- `salary`, `fees`, `ageLimits`, `vacancyCategory`, `selectionStages`, `syllabi`: `0/77` (`0%` — `PARSER_MISSING` / `SOURCE_MISSING` in upstream scrapers).

## Query & Mapping Bugs Found
- `QUERY_MISSING`: `getFrontendRecruitmentBySlug` did not include `exams: { include: { stages: true, syllabi: true } }`.
- `MAPPING_MISSING`: `mapDbRecruitmentToFrontend` hardcoded `selectionStages: []`, `examPattern: []`, `syllabusTopics: []`, and only matched `fee_deadline`, `exam`, `result` (omitting `fee_last_date`, `exam_date`, `result_date`).
