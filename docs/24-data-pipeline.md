# 24 — Government Source Adapters & Processing Pipeline

## Source Adapters (`src/server/sources/`)
- **Priority 1:** `OJAS`, `GPSC`, `GPSC_OJAS`, `GSSSB`, `GPSSB`.
- **Priority 2:** `GPRB`, `GHC`, `SEB`, `GSRTC`, `MUNICIPAL`.
- `fetchWithResilience()` handles timeouts (`8000ms`), exponential backoff retries, ASP.NET WebForms postback field extraction (`extractAspNetPostbackFields`), Gujarati numeral normalization (`૦-૯` → `0-9`), and anti-bot challenge detection (aborts without bypassing CAPTCHAs).

## Processing Pipeline (`src/server/ingestion/pipeline.ts`)
- `Discover → Fetch → Normalize → Deduplicate → Store (Pending/Needs Review)`.
- Deduplicates by `(authorityCode, adNumber)` or normalized title slug.
- Routes `corrigendum` notices into `RecruitmentUpdate` without overwriting existing recruitment dates.
- Preserves previously published records when a source temporarily fails.
