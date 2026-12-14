# ExamAhead — Phase 11.6: Recruitment & Updates Redesign

**Repository:** `dipesh4036/examahead`
**Baseline:** `f2d130d437716d3c5694a1ff7cf778eabc48e848`
**Direction:** Modern Academic Workbench — Forest & Brass
**Scope:** Job discovery, recruitment detail, updates feed, update detail, and their query/data contracts.

## 1. Objective & mandatory skill workflow

Act as a senior product designer, frontend engineer, and data-quality engineer. Deliver a professional, compact, trustworthy recruitment workspace, not just a visual restyle. Preserve the Phase 11.2 routing, Phase 11.3 design tokens, Phase 11.4 shell, and Phase 11.5 dashboard functionality.

- Read `AGENTS.md`, `PRODUCT.md`, `DESIGN.md`, `ARCHITECTURE.md`, `skills-lock.json`, and `docs/redesign/01-product-ux-audit.md` through `10-main-dashboard.md` where relevant.
- Use the installed pinned Impeccable skill: context once, Operate mode for lists and filters, Read mode for detail pages; read the relevant new-work, operate, layout, adapt, harden, audit, and craft-floor references before edits.
- Use Hallmark full redesign in app scope: read redesign, flow/app screens, relevant craft, gates, and responsive references. Capture before screenshots, list files and wiring to preserve, apply the locked design system, and run before/after sloplint with the actual app URL. Record any justified waivers. Do not apply marketing hero rules to work screens.
- Stageshow is reserved for Phase 11.12. Do not introduce simulated product UI into functional pages.
- If a skill command cannot run, record the exact failure and perform manual visual review; never claim a detector pass that did not occur.
- Do not upgrade skills or dependencies unnecessarily. No paid services.

## 2. Actual baseline findings — fix the causes

These are independently inspected source/screenshot findings, not hypothetical tasks:

- `src/app/(public)/jobs/page.tsx` requests 50 database results per page; `src/features/jobs/components/job-discovery-view.tsx` filters and slices those results again into 12 rows. `totalPages` and displayed result count use the local subset, not the complete matching dataset. A page transition can skip or lose valid results.
- `src/features/jobs/hooks/use-job-filters.ts` already encodes many filters in the URL, but the server consumes only `q`, authority and page. `filter-jobs.ts` applies the remaining filters and sorting to a partial dataset. Closing-soon logic can include negative days remaining.
- `listFrontendRecruitmentsPaginated()` currently orders by `updatedAt`; latest recruitment must be based on meaningful official publication dates, not merely the last ingestion time. The updates repository has a hidden 100-record cap and the feed slices five records locally.
- Phase 11.5 screenshots `jobs-1440-verified.png` and `jobs-390-verified.png` show OPT–OUT removed, but the desktop uses a bulky filter column and repetitive missing metadata; on 390px the first job starts around y=515, with key actions below the bottom navigation. The header and toolbar need substantially less vertical space.
- Existing update feed/detail repeat the same official title and description, and the feed imports category metadata from `mock-updates.ts`. Guest users can see personal-only controls. Some detail labels use inconsistent serif typography and old dashboard hash links.
- Phase 11.5 authenticated dashboard visual verification is still pending. Do not claim this phase resolves that external blocker.

## 3. File-level implementation scope

Inspect exact dependencies before editing. Main candidates:

- `src/app/(public)/jobs/page.tsx`, `jobs/[slug]/page.tsx`
- `src/app/(public)/updates/page.tsx`, `updates/[slug]/page.tsx`, and the seven category page files
- `src/features/jobs/components/{job-discovery-view,job-filters,job-listing-card,job-details-view,sticky-apply-summary}.tsx`
- `src/features/jobs/hooks/use-job-filters.ts`, `src/features/jobs/utils/filter-jobs.ts`, `src/features/jobs/types.ts`
- `src/features/updates/components/{updates-feed-server,updates-feed-view,update-details-view}.tsx`, `src/features/updates/types.ts`
- `src/server/repositories/recruitment-repository.ts`, `src/server/validation/notice-filter.ts`
- Relevant shared document/status/state components, date utilities, and navigation query helpers.

Create small typed query parsers, data contracts, category config or reusable UI components where justified. Keep existing URLs, IDs, test hooks, official source links, and mutation contracts. No deletion without a reviewed file-level plan.

## 4. P0 — Correct server-side pagination, search, filters and sorting

Use one authoritative query contract shared by the server loader and client URL controls. Keep existing URL keys compatible: `q`, `authority` (legacy `auth`), `tab`, `qual`, `dept`, `class`, `emp`, `salary`, `exp`, `eligibility`, `deadline`, `saved`, `sort`, `view`, `page`.

- Parse/validate untrusted search params, including arrays, invalid enums, negative/fractional/huge page numbers, and excessively long searches. Use a single page size of 12 for recruitment lists.
- Apply all active filters and sort order across the complete matching dataset BEFORE pagination. Return `items`, `total`, `page`, `pageSize`, and `totalPages` from a consistent snapshot or clearly defined equivalent.
- Use database filtering/order/count wherever correct. For profile-derived eligibility or derived status that cannot safely be expressed in SQL, use a documented, bounded server-side evaluation strategy that produces exact matches and totals before paging. Never evaluate only the current page then claim global results. If a safe resource bound prevents exact evaluation, surface a clear limitation rather than silently lying about totals.
- Handle saved-only using the authenticated user's server-side bookmarks. Never expose other users' records; no personalized response in a public shared cache. Guest personal filters must offer sign-in with safe return URL rather than falsely show zero matches.
- Keep unknown numeric values null; salary/experience filters must not guess. Normalize authority consistently (including source portal vs recruiting board). Search Gujarati and English titles, ad numbers, authority, department and supported qualification fields consistently with the search placeholder.
- Closing soon requires an actual future/today deadline within the chosen range and a valid open status; exclude closed/cancelled/non-recruitment records. Use IST date utilities.
- Stable sorting with a unique tie-breaker; unknown dates/salary/vacancies last where appropriate. Latest must not promote old records just because a sync ran. No fabricated published date.
- Remove client re-filtering/re-slicing of a server-paginated result. Display exact `Showing X–Y of Z` from the server contract; hide pagination when unnecessary. Handle out-of-range pages consistently. Reset page when filters change, not when list/grid presentation alone changes.
- Debounced search with a responsive local input, preserve query on refresh/share, intentional history behavior for page/filter changes, no stale results or excessive requests.
- Implement equivalent server-authoritative pagination and search/authority/category/sort handling for updates. Preserve all seven category URLs. Personal tracked-only/unread modes must use current user state; no global cap of 100 masquerading as all updates.

## 5. Job discovery — professional list-first layout

Design a workbench where a candidate can identify a relevant job, deadline, and trust status in seconds.

- Compact page heading (`Discover jobs`) and useful one-line context; remove redundant tall separator/intro spacing.
- One cohesive toolbar: search, primary quick filters, filter count, sort, and list/grid toggle only if both are genuinely useful. Keep existing useful filtering functionality.
- Desktop: efficient list/table-like rows with clear title, authority/ad number, verified status, deadline and relevant published metadata. Avoid nested card grids and a thick separate card around every control group. Optional advanced filters in a narrow collapsible panel or sheet; do not permanently sacrifice content width unnecessarily.
- Tablet: preserve usable reading area with the compact shell rail; adapt filters rather than squeezing the desktop layout.
- Mobile: search on first line, compact filter/sort controls on the next, horizontally reachable status tabs with a visible overflow affordance or accessible menu. No orphaned view-toggle row. Show first useful job much earlier than baseline (target first title visible around y=350–400 at 390x844 with default content). No forced clipping of Gujarati titles. All actionable controls have 44px touch targets.
- One clear hierarchy per job: title, authority/ad number, true status and deadline, known vacancies/salary/qualification, then save and details. Consolidate missing optional fields into a single plain verification message; do not remove the distinction between unknown and zero. Full details must still show required information and uncertainty.
- Use semantic status colors sparingly. Distinguish application status, eligibility, and data verification; no invented counts, false urgency, or 'eligible' without verified mandatory rules. For signed-out users, offer eligibility sign-in clearly instead of implying a personalized result.
- Make the title a real link. Keep bookmark action separate (no nested interactive controls), show state, rollback on failure, and sign-in callback for guests.
- Preserve list/grid mode if meaningful; both render the same server result set. Prefer list as default.

## 6. Recruitment detail — decision-first reading experience

Redesign `/jobs/[slug]` with clear breadcrumbs, Geist UI heading, authority/ad number, deadline, application status and verification state. Use the original title and accessible Gujarati typography.

- Above the fold: critical decision information, official notification/portal action, save and application tracking. External action must be labeled accurately (official notice versus actual application portal); do not imply direct application inside ExamAhead.
- Organize sections: overview, important dates, eligibility with reasons and unknown requirements, vacancy/salary/fees, selection process, syllabus/resources, official documents, related updates/corrigenda.
- Use a readable content column and an optional sticky desktop action summary; mobile uses a compact non-overlapping action area above the shell bottom nav. Verify zoom, short viewports and keyboard access.
- Preserve original source PDF links and evidence. Separate source publication date from ingestion timestamp; label uncertain/unknown data. Never fabricate a field or populate a missing syllabus with AI content.
- Disabled/closed/cancelled/unknown-date states must not present misleading 'Apply now' actions. Keep access to official notices where appropriate. Preserve official portal links, application tracking and sharing.
- Fix stale hash links to valid routes or real in-page anchors; test all TOC/section links and related records. Verify direct slug refresh and real 404 behavior.

## 7. Updates feed & detail — fast official notice inbox

- Build a compact, scan-friendly feed with a consistent category selector, search, board filter, and sort. Seven categories plus All Updates remain reachable on mobile.
- Each row shows title once, authority/ad number when known, category, genuine published date, optional distinct summary, official source and detail link. If the summary repeats the title or is generic, omit it from list display without deleting the source text. Do not heuristically alter the official notice itself.
- Show unread/bookmarked/tracked filters and actions only when authenticated and appropriate. Guest actions that require sign-in should explain that requirement and preserve return URL; do not present mock unread states.
- Move production category metadata out of `mock-updates.ts` into a typed real configuration (preserve existing exports if fixtures need them). Check other production imports for mock data.
- Update detail: original title, readable body without duplicated paragraphs, publication/provenance, official PDF/source, verified related recruitment link, and corrigendum old/new values only if evidence exists. Unknown fields remain unknown.
- Deduplicate only proven duplicate feed records or exact redundant presentation text; never merge distinct official updates by title similarity. No destructive database cleanup.

## 8. Data integrity and security regression checks

- Preserve Phase 11.5 Unicode OPT–OUT exclusion. Test hyphens, en/em dashes, whitespace, case, Gujarati notices, and genuine recruitment titles. Ensure SQL predicate and pure classifier agree or explicitly document the limitation; avoid overbroad substring rules that hide valid jobs.
- Use actual official document category and provenance where available; title heuristics are fallback, not proof of recruitment identity. Prevent non-recruitment records from being displayed as Open or recommended.
- Review existing `getFrontendRecruitmentBySlug` for invalid/non-recruitment records and safe related notice behavior. Do not delete legacy rows or silently alter official facts.
- Preserve proxy/DAL/API guards, ownership, CSRF, distributed rate limits, safe callback URLs, and database-only server modules. No browser-side secrets or unnecessary public raw-data endpoints.
- Do not redesign other modules or rewrite the ingestion pipeline in this phase. Document remaining backend data issues separately.

## 9. Testing and visual acceptance

Create `src/server/__tests__/phase11-6-recruitment-updates.test.ts` and additional integration/browser tests as needed.

- Isolated DB dataset with at least 61 recruitments and 105 updates to cross old caps. Test page 1/2/3 and final page, no gaps/overlaps, total accuracy, stable sort, filter results outside the first old 50/100, combined filters, null values, IST boundaries, invalid query params, legacy authority alias, zero results, and out-of-range pages.
- Verify eligibility and saved filters with two isolated accounts and guest access; tests must not bypass real production authorization. Distinguish local test session from real OAuth browser verification.
- Verify category routes, detail links, official documents, bookmark/read tracking, error recovery, refresh/back/forward and filter URL sharing. Test slow responses and rapid typing.
- Capture before/after rendered screenshots for jobs list, mobile filters, list/grid, representative job detail, updates list/category/detail, empty results and loading/error states. Use real existing public records or clearly labeled isolated fixtures, no personal info.
- Viewports: 320, 360, 390, 430, 768, 1024, 1280, 1440, 1920; also landscape/short viewport, English/Gujarati, light/dark, keyboard navigation and 200% zoom. Check no overflow, clipping or bottom-nav overlap, meaningful contrast and focus, accessible scrollable tabs and overlays.
- Use Impeccable critique/adapt/audit and Hallmark `sloplint --scope app --render --kept` per installed instructions. Inspect screenshots manually; fix visible issues even when detectors return zero. No fake results.
- Run `bun run arch:check`, Prisma generation, `bunx next typegen`, `bunx tsc --noEmit`, `bun run lint`, `bun test`, `bun run build`, dependency/security checks and GitHub CI. Existing tests must keep passing without weakening assertions.

## 10. Deliverables & stop condition

Create `docs/redesign/11-recruitment-updates.md` and `docs/redesign/screenshots/phase-11.6/` with redacted/public screenshots.

Report exact files changed, before/after visual findings, pagination contract with test evidence, filter/sort behavior, accessibility and responsive results, actual skill audit outputs, test counts, CI URL, and unresolved limitations. Commit and push to main after passing verification.

Do not declare completion if double pagination or inaccurate totals remain. If authenticated OAuth screenshots are blocked, explicitly report that separately. Preserve existing production routes, design system and user data. Budget: ₹0/month. No landing page, paid tooling, unrelated features or destructive migrations. Stop after Phase 11.6; Phase 11.7 (Exams & Preparation) is separate.
