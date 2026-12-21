# Phase 13.4 — Recruitment Ranking & Pagination

- **Latest Tab:** Dated recruitments (`publishedAtIso != null`) ordered newest `publishedAtIso` first, followed by discovered records (`publishedAtIso == null`, ordered `createdAt desc`) without fabricating official publication dates.
- **Exclusions & Dedup:** Excludes `closed`, `cancelled`, `postponed`, and non-recruitment notices (`isNonRecruitmentNoticeTitle`), deduplicating by `authorityCode::adNumber`.
- **Pagination:** Preserves `batchSize = 50, maxPages = 12` cursor-based batching in `dashboard-repository.ts` and adds `Load more recruitments` (`offset` + `limit = 20`) when `hasMore === true`.
- **Closing Soon Tab:** Nearest IST `application_close` deadline first, distinguishing `application_close` from `fee_deadline`/`fee_last_date`, with `Closes today` / `Closes tomorrow` / `X days left` urgency labels.
