# Phase 13.5 — Data Audit (77 DB Records & 10 DataSources)

## Record Classification (`77` total in PostgreSQL)
- **Actual recruitments:** `70`
- **Filtered non-recruitment notices (`isNonRecruitmentNoticeTitle`):** `7`
- **Results / Merit lists:** `0`
- **Corrigenda:** `0`
- **Duplicates (`authority::adNumber`):** `0`

## Source Integrations (`DataSource`)
- Succeeded (`8`): `OJAS`, `GPSC`, `GPSC_OJAS`, `GSSSB`, `GPSSB`, `GHC`, `SEB`, `GSRTC`
- Failed (`2`): `GPRB` (`https://lrdgujarat2021.in`), `MUNICIPAL` (`https://ahmedabadcity.gov.in`)

## Field Coverage Denominators (`77` records)
- `adNumber`: `77/77` (`100%`), `sourceUrl`: `77/77` (`100%`), `officialPdf`: `38/77` (`49.4%`)
- `publishedAtIso`: `16/77` (`20.8%`), `appClose`: `15/77` (`19.5%`), `jobClass`/`employmentType`: `14/77` (`18.2%`)
- `examDate`: `3/77` (`3.9%`), `appStart`: `2/77` (`2.6%`), `feeDate`: `1/77` (`1.3%`)
- `vacancyTotal`/`educationSummary`: `1/77` (`1.3%`)
- `salary`, `fees`, `ageLimits`, `vacancyCategory`, `selectionStages`, `syllabi`: `0/77` (`0%` — `PARSER_MISSING` when `GEMINI_API_KEY` is absent or PDF text was not parsed).
