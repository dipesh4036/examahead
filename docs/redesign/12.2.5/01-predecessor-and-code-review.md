# Phase 12.2.5 — Predecessor & Code Review

- **Predecessor Commits:** `c139f740588e653b670e20dfa284a6fb32aecf09` (12.2.1–12.2.4, CI ✓ `5011373...`) and `1257b4acfa65e71c6ef33d41e98b26359e9ccc23` (obsolete Phase 11 docs removal, CI ✓ `5011403...`).
- **Concrete Bugs Fixed in Phase 12.2.5:**
  1. `home-feed.ts`: `parseStrictIsoDay` previously accepted timezone-less timestamps; now requires strict `YYYY-MM-DD` or timezone-qualified ISO (`Z` / `±HH:MM`). `rankNewRecruitments` now sorts by effective known `isoDay DESC` across both `official` and `discovered` (official wins ties on same day), with future dates never marked `NEW`.
  2. `dashboard-repository.ts`: `newRecruitments` split into indexed `publishedAtIso != null` (`take: 60`) + `publishedAtIso == null` (`take: 60`) so newly discovered undated rows are never buried behind >200 older dated rows; `closingSoon` now queries `importantDate` ordered by `dateIso ASC`; `updatesRes` uses IST day instead of UTC `.slice(0, 10)`; `eventsRes` falls back to `"OTHER"` instead of `"GPSC"`.
  3. `recruitment-repository.ts`: `mapDbUpdateToFrontend` uses IST day instead of UTC slice; `listFrontendCalendarEventsFiltered` falls back to `"OTHER"` instead of `"GSSSB"`.
  4. `filter-jobs.ts`: `isClosingSoonJob` now excludes `postponed`, `cancelled`, and `upcoming` (matching Home Closing Soon).
  5. `dashboard-view.tsx`: Fixed DOM/mobile reading order (`New Recruitments → Closing Soon → Latest Updates → Upcoming Exams → Activity & Study`), separate `My Applications` & `Saved Jobs` links, and section-level `ErrorState` rendering.
  6. `exam-calendar-view.tsx`: Empty-range `.ics` export no longer falls back to exporting all events.
