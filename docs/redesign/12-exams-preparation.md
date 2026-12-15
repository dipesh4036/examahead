# Phase 11.7 — Exams & Preparation Redesign

**Baseline commit:** `4e63e8da6ea69717b485d774320a90cb4f040dea`  
**Direction:** Modern Academic Workbench — Forest & Brass (`Operate` + `Read` modes)

---

## 1. File-Level Changes

### Date Utilities, Clash Logic, ICS Export & Query Contracts
- `src/lib/dates.ts` — Extended with `isValidIsoDate`, `formatIstShortDate`, `shiftDay`, `getIstWeekMeta`, `shiftWeek`.
- `src/features/calendar/utils/clash.ts` (created) — `detectExamClashes` separates `confirmedClashIds` (timed overlap, adjacent endpoints non-overlapping) from `sameDayConflictIds` (untimed same-day active exams) and excludes cancelled/postponed exams.
- `src/features/calendar/utils/ics.ts` — RFC 5545 compliant: CRLF, 75-octet UTF-8 line folding (`foldIcsLine`), header-injection sanitization, `DTSTAMP`, UTC conversion (`+05:30` IST -> `Z`) without inventing missing `DTEND`, exclusive all-day `DTEND`, and `STATUS` mapping (`CONFIRMED`/`TENTATIVE`/`CANCELLED`).
- `src/features/calendar/query.ts` (created) — `parseCalendarSearchParams`, `serializeCalendarSearchParams`.
- `src/features/preparation/query.ts` (created) — `EXAMS_PAGE_SIZE = 12`, `SYLLABUS_PAGE_SIZE = 12`, `PAPERS_PAGE_SIZE = 12`, `parseDirectorySearchParams`, `parsePapersSearchParams`.

### Server Repositories & Route Loaders
- `src/server/repositories/recruitment-repository.ts` — Added `listFrontendCalendarEventsFiltered` (removed `take: 200` starvation), `listFrontendExamHubsPaginated` (filters upcoming events by `dateIso >= todayIso`, removes `take: 50` cap), `listFrontendSyllabiPaginated`, direct `getFrontendSyllabusBySlug` (`findUnique`), and `listFrontendQuestionPapersPaginated` (removes `take: 100` cap, returns `availableYears`).
- `src/app/(public)/exams/calendar/page.tsx` — Server-provided `todayIstIso`, URL-parsed filters, `isAuthenticated`.
- `src/app/(public)/exams/page.tsx` & `src/app/(public)/exams/[slug]/page.tsx` — Server pagination, `isAuthenticated`, and guarded `hub.recruitmentId` filtering so hubs without a recruitment never match unrelated empty-ID papers/updates.
- `src/app/(public)/preparation/page.tsx`, `syllabus/page.tsx`, `syllabus/[slug]/page.tsx`, `papers/page.tsx` — Server pagination, `isAuthenticated`, and URL search parameter forwarding.

### Redesigned Views
- `src/features/calendar/components/exam-calendar-view.tsx` — Removed hardcoded `MONTHS`/`WEEKS` and module-level `TODAY_ISO`; dynamic IST month/week/agenda navigation, URL-synced filters/views, mobile-first Agenda default, semantic tokens (removed `border-[#263C30]`, `text-[#E8D5A7]`, tracked uppercase labels), and guest sign-in prompt.
- `src/features/calendar/components/event-detail-drawer.tsx` — Confirmed vs same-day conflict alerts, valid-ID/authenticated `Track Exam` gating, official source link, and single-event `.ics` export.
- `src/features/preparation/components/exams-directory-view.tsx` & `exam-hub-view.tsx` — Search/board filters, server pagination, deduplicated overview text, Geist Sans detail heading, null-safe age limits, and empty-pattern handling.
- `src/features/preparation/components/preparation-overview-view.tsx`, `syllabus-library-view.tsx`, `syllabus-detail-view.tsx`, `papers-library-view.tsx` — Honest guest vs authenticated headings/tracking, removed `"(Mock index)"`, removed broken `Syllabus` links when `syllabusSlug === ""`, mobile stacked rows for papers, and server pagination.

### Tests & Evidence
- `src/server/__tests__/phase11-7-exams-preparation.test.ts` (created) — 9 test cases covering IST year/leap-year transitions, clash boundaries, RFC 5545 ICS rules, query parsing, and regression contracts.
- `docs/redesign/screenshots/phase-11.7/` — Before/after captures across calendar (month/week/agenda/drawer/dark/mobile), exams directory/detail, preparation, syllabus, and papers.

---

## 2. Skill-by-Skill Evidence Table

| Skill | Version / Path | Guidance Applied | Actual Checks Run | Findings Fixed | Blockers / Waivers |
|---|---|---|---|---|---|
| **Hallmark** | `Nutlope/hallmark` (`04977e15`) | App-scope redesign (`--scope app`), token discipline | `sloplint.mjs ... --genre modern-minimal --scope app --render` | Fixed `11` baseline FAILs (`FAIL 4` nested cards, `FAIL 19` dashes, `FAIL 26a` focus, `FAIL 48` hex literals, `FAIL 67` uppercase label) -> `0 FAIL` | Puppeteer render tier skipped (`puppeteer-core` absent; Playwright used). `4 REFLEX 26b` waived (`Button` primitive owns `:active`/`:disabled`) |
| **Impeccable** | `pbakaus/impeccable` (`9196bd73`) | `Operate` (calendar/directories/tables) & `Read` (exam hub/syllabus detail) | Direct fallback review against `PRODUCT.md`, `DESIGN.md`, `operate.md`, `craft-floor.md` | Fixed Geist Sans headings, mobile Agenda default, guest/empty states | `impeccable context` binary blocked in sandbox (`operation not permitted`) |
| **Astryx** | `meta/astryx` (`983fec7c`) | Component semantics & consistent accessible states | Audited `SelectValue`, `aria-pressed`, disabled/empty states | Fixed empty-ID `Track Exam` guards and `SelectValue` labels | No `@astryxdesign/*` runtime installed |
| **21st** | `21st-dev/skill` (`b4a32b12`) | Calendar toolbar, compact directory rows, responsive table-to-stack | Pattern comparison against existing Base UI primitives | Mobile stacked paper rows (`md:hidden`) + desktop `<Table>` | Offline/free only; no hosted generation |
| **Unslop** | `heydamir/unslop` (`896748a3`) | 9-pass refinement (spacing, color, copy, type, layout) | Before/after visual inspection (`1440`, `390`) | Removed `"(Mock index)"`, duplicate overviews, `font-serif` detail headings, and `ArrowRight` glue | None |
| **Hairline UI** | `.agents/skills/fix-*` (7 skills) | `fix-mobile`, `fix-dark-leaks`, `fix-scroll`, `fix-buttons`, `fix-ui-lag`, `fix-3g`, `fix-ai-tells` | Playwright 10-viewport audit (`320`–`1920` + `640x360`) | `0` overflows, `0` console/page errors, `16px` mobile inputs, `cursor-pointer` buttons | None |
| **Stageshow** | `benjitaylor/skills` (`299140fa`) | Reserved for Phase 11.12 | Verified no fake UI in functional views | None needed | Deferred to Phase 11.12 |

---

## 3. Remaining Phase 11.6 Observations & Blockers
- **Phase 11.6 source-title note:** Some ingested official notice titles from GPSSB/GPSC contain repeated phrases inside the source string itself (preserved verbatim to avoid altering official facts).
- **Pending external verification:** Live authenticated OAuth `/dashboard`, two-account isolation, and authenticated workspace screenshots remain pending owner Google OAuth sign-in.
