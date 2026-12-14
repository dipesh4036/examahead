# Phase 11.6 — Recruitment & Updates Redesign

**Baseline commit:** `f2d130d437716d3c5694a1ff7cf778eabc48e848`  
**Direction:** Modern Academic Workbench — Forest & Brass (`Operate` + `Read` modes)

---

## 1. Exact Files Changed

### Shared Query Contracts & Validation
- `src/features/jobs/query.ts` (created) — Authoritative URL query parser/serializer (`parseJobSearchParams`, `serializeJobSearchParams`), `JOBS_PAGE_SIZE = 12`, `MAX_JOB_PAGE = 10000`, `MAX_JOB_QUERY_LENGTH = 120`, legacy `auth` -> `authority` normalization.
- `src/features/updates/config/categories.ts` (created) — Production `UPDATE_CATEGORIES` configuration (moved out of `mock-updates.ts`).
- `src/features/updates/query.ts` (created) — Authoritative updates URL query parser/serializer (`parseUpdateSearchParams`, `serializeUpdateSearchParams`), `UPDATES_PAGE_SIZE = 12`.
- `src/features/jobs/utils/filter-jobs.ts` — Fixed `isClosingSoonJob` to exclude closed jobs and negative `daysRemaining`; added deterministic `id` tie-breakers and null-last sorting.
- `src/features/jobs/hooks/use-job-filters.ts` — Uses `parseJobSearchParams` and `serializeJobSearchParams`; preserves `page` when only `view` (`list`/`grid`) changes.

### Server Repositories & Route Loaders
- `src/server/repositories/recruitment-repository.ts` — Replaced `pageSize: 50` / `updatedAt` ordering with `listFrontendRecruitmentsPaginated` (`JOBS_PAGE_SIZE = 12`, full-dataset filter/sort before pagination, `userId`-scoped `savedOnly`, guest auth detection via `requiresAuthForFilter`, `publishedIso: row.publishedAtIso ?? ""`, pure `isNonRecruitmentNoticeTitle` guard). Added `listFrontendUpdatesPaginated` removing the `take: 100` cap. Updated `getFrontendRecruitmentBySlug` to exclude non-recruitment notices.
- `src/app/(public)/jobs/page.tsx` — Parses full `searchParams` via `parseJobSearchParams` and passes `serverPage`, `serverPageSize`, `serverTotalPages`, `requiresAuthForFilter`, `truncatedEvaluation`, and `isAuthenticated`.
- `src/app/(public)/jobs/[slug]/page.tsx` — Passes `isAuthenticated` to `JobDetailsView`.
- `src/app/(public)/updates/page.tsx` and the 7 category pages (`admit-cards`, `answer-keys`, `corrigendum`, `document-verification`, `exam-schedule`, `new-recruitment`, `results`) — Forward `searchParams` to `UpdatesFeedServer`.
- `src/app/(public)/updates/[slug]/page.tsx` — Passes `isAuthenticated` to `UpdateDetailsView`.

### Redesigned UI Components
- `src/features/jobs/components/job-discovery-view.tsx` — Removed client-side `filterAndSortJobs` and local slicing; compact header/toolbar, collapsible desktop filters (default collapsed), mobile filter drawer, horizontal scrollable tabs with overflow fade, guest sign-in prompt, and exact `Showing X–Y of Z recruitments`.
- `src/features/jobs/components/job-listing-card.tsx` — Scannable list row hierarchy, collapsed missing optional metadata into one plain verification line, guest `DataTrustBadge` instead of misleading eligibility, separate 44px mobile bookmark target and `View details` link.
- `src/features/jobs/components/job-details-view.tsx` — Geist Sans UI heading, wrapped `break-all` source link (fixing URL overlap with PDF evidence), separate published date, honest empty-state text for unextracted selection/syllabus/checklist sections, replaced stale `/dashboard#preparation-overview` link with `/preparation`, guest sign-in gating on Save/Track actions.
- `src/features/jobs/components/sticky-apply-summary.tsx` — `getOfficialActionLabel` distinguishing official notification PDF vs portal vs closed notice; mobile sticky bar positioned cleanly above bottom nav (`bottom-16`).
- `src/features/updates/components/updates-feed-server.tsx` — Server-side pagination and auth detection via `listFrontendUpdatesPaginated`.
- `src/features/updates/components/updates-feed-view.tsx` — Removed `mock-updates` import and 5-item local slice; URL-synced search/authority/sort/tracked/page, omitted generic/duplicate summaries, hid unread/bookmark/tracked controls from signed-out guests.
- `src/features/updates/components/update-details-view.tsx` — Geist Sans UI heading, deduplicated `shortDescription` vs `fullDetails`, and guest sign-in CTA instead of read/save mutations.

### Tests & Documentation
- `src/server/__tests__/phase11-6-recruitment-updates.test.ts` (created)
- `docs/redesign/11-recruitment-updates.md` (created)
- `docs/redesign/screenshots/phase-11.6/` (before & after screenshots)

---

## 2. Before vs. After Visual Findings
- **Jobs Discovery (`1440x900`):** Before had a permanent 260px filter sidebar, tall header divider, and 5-column `dl` inside every card repeating `"Not announced"` / `"Verify official..."`. After collapses desktop filters by default, displays 4 complete scannable job rows above the fold, and collapses missing optional metadata into one verification line.
- **Jobs Discovery (`390x844`):** Before pushed the first job link down to `y = 602.69px` with an orphaned view-toggle row and clipped tabs. After removes the mobile view-toggle row, tightens the header/toolbar, adds a horizontal scroll fade on tabs, and brings the first job link up to `y = 457.69px` (`-145px`) with full actions visible above the bottom navigation.
- **Job Detail (`1440x900`):** Before had `Primary source` URL overlapping `PDF evidence` (`https://ojas.gujarat.gov.in/...Page 1`), `font-serif` heading, and stale `/dashboard#preparation-overview` link. After fixes URL wrapping (`break-all min-w-0`), switches to Geist Sans heading, and links to `/preparation`.
- **Updates Feed & Detail (`1440x900`):** Before showed `Unread` badges, `Mark read`, `Only my tracked exams (0)`, and `Save` controls to signed-out guests, repeated the full title above `Mark read`, and duplicated `exam schedule notice from GPSSB` twice on the detail page. After hides personal controls for guests, removes duplicate titles/paragraphs, and renders a clean notice inbox.

---

## 3. Pagination, Filter & Sort Contract
- **Single Page Size:** `12` (`JOBS_PAGE_SIZE`, `UPDATES_PAGE_SIZE`).
- **Full-Dataset Evaluation:** Active filters and sort orders execute across the complete matching dataset (`MAX_SERVER_EVALUATION_ROWS = 500` for derived eligibility/status with explicit `truncatedEvaluation` flag) **before** slicing `(page - 1) * 12 .. page * 12`.
- **Sort Rules:** `latest` orders by `publishedAtIso` descending (never `updatedAt`, nulls last, `id` tie-breaker); `closing_soon` excludes `closed` and `daysRemaining < 0`; `highest_salary` and `most_vacancies` preserve `null` as unknown and sort nulls last.
- **Guest Personal Filters:** `saved=1`, `tab=eligible`, `eligibility=eligible|not_eligible`, and `tracked=1` return `requiresAuthForFilter` so the UI displays a clear sign-in prompt with `callbackUrl` instead of false zero-result counts.

---

## 4. Skill & Tool Audit Outputs
- **Impeccable:** `impeccable context` binary returned `operation not permitted` in the terminal sandbox; per skill fallback instructions, `PRODUCT.md`, `DESIGN.md`, `ARCHITECTURE.md`, `operate.md`, and `craft-floor.md` were read and applied directly.
- **Hallmark `sloplint`:** Ran before (`0 FAIL, 2 REFLEX, 0 WARN`) and after (`--scope app --render --kept`); fixed `FAIL 19` em-dash copy in `job-details-view.tsx`. `render tier` skipped because `puppeteer-core` is not installed in the repo (Playwright with Chrome was used instead). `FAIL kept` on refactored handler strings reflects intentional replacement of inline `filterAndSortJobs` handlers with URL-synced handlers.
- **Playwright Multi-Viewport Audit (`http://localhost:3100`):** Tested `320`, `360`, `390`, `430`, `768`, `1024`, `1280`, `1440`, `1920`px across `/jobs`, `/jobs/[slug]`, `/updates`, `/updates/[slug]`:
  - `hasOptOut`: `false`
  - `overflows`: `[]` (`0` horizontal overflows at all 9 viewports)
  - `consoleErrors`: `[]`
  - `pageErrors`: `[]`

---

## 5. Remaining Limitations
- Authenticated `/dashboard`, saved-job, and eligibility-filtered screenshots remain pending owner Google OAuth sign-in in the browser.
- Existing legacy DB records with null `salary`, `vacancy`, or `publishedAtIso` continue to display honest `"Not published"` / `"Verify in official notification"` states until backend ingestion/reconciliation populates verified fields.
