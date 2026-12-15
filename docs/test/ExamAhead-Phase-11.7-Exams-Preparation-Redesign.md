# ExamAhead — Phase 11.7: Exams & Preparation Redesign

**Baseline:** `4e63e8da6ea69717b485d774320a90cb4f040dea`  
**Scope:** Exam directory, exam detail hubs, exam calendar, preparation overview, syllabus library/detail, previous question papers.  
**Goal:** A professional, bilingual, responsive exam workbench that makes finding, understanding and preparing for real examinations effortless.

## 1. Mandatory design workflow (permanent)

Before edits, read `AGENTS.md`, `PRODUCT.md`, `DESIGN.md`, `ARCHITECTURE.md`, `skills-lock.json`, `docs/redesign/design-skill-workflow.md` and the previous phase reports. Read the relevant installed SKILL.md files and their referenced playbooks, using actual local skill paths. Follow the existing permanent rule for every current and future frontend task.

- **Hallmark:** full redesign, app scope; preflight, baseline screenshots, kept wiring, visual hierarchy, tokens and final sloplint.
- **Impeccable:** Operate mode for interactive pages; Read mode for syllabi and exam details. Run context once; if blocked, report and follow the direct-reading fallback. Apply critique, shape, layout, adapt, harden, polish and accessibility guidance.
- **Astryx:** component anatomy, semantics, interaction states and consistency. Keep Base UI/shadcn; do not install an alternative runtime design system.
- **21st:** inspect appropriate calendar, library, filter and timeline patterns using available reference discovery. Adapt to our tokens; do not clone brand identities, use paid generation or publish our private code.
- **Unslop:** audit and follow the nine refinement passes in the installed skill; eliminate generic decoration and repeated content.
- **Hairline UI:** apply all seven installed `fix-mobile`, `fix-dark-leaks`, `fix-scroll`, `fix-buttons`, `fix-ui-lag`, `fix-3g`, `fix-ai-tells` checks.
- **Stageshow:** read scope and reserve actual demo implementation for Phase 11.12; never substitute faux UI for a functional screen.

Check local skill availability against the pinned lockfile and recorded Hairline checksums. Restore missing skills only from their recorded official sources and pinned revisions, with provenance verification. Do not update versions or introduce paid tools without owner approval. Preserve the existing design-workflow section in `AGENTS.md` and the generated Next.js blocks. Record exact references read, commands, results, and any unavailable checks; never claim a blocked check passed.

## 2. Baseline audit and file-level plan

Inspect actual public screens in the running app at mobile/tablet/desktop, light/dark and both languages. Record before screenshots and existing actions, links, fields, test hooks and state behavior. Keep the Modern Academic Workbench identity; improve composition, not just colors. Use the Phase 11.6 compact Jobs/Updates pages as a consistency reference, not a template to blindly copy.

Primary files to inspect and modify as needed:

- `src/app/(public)/exams/page.tsx`, `[slug]/page.tsx`, `calendar/page.tsx`
- `src/app/(public)/preparation/page.tsx`, `papers/page.tsx`, `syllabus/page.tsx`, `syllabus/[slug]/page.tsx`
- `src/features/calendar/components/exam-calendar-view.tsx`, `event-detail-drawer.tsx`, `src/features/calendar/utils/ics.ts`, `types.ts`
- `src/features/preparation/components/exams-directory-view.tsx`, `exam-hub-view.tsx`, `preparation-overview-view.tsx`, `syllabus-library-view.tsx`, `syllabus-detail-view.tsx`, `papers-library-view.tsx`, and `types.ts`
- `src/lib/dates.ts`, `src/server/repositories/recruitment-repository.ts`, relevant workspace/progress providers and API contracts
- Shared components and tokens only if a reusable defect needs fixing.

Do not delete routes or replace working component trees without a documented plan. Preserve existing URLs, route groups, proxy, DAL, API authorization and security. Keep changes focused on this phase.

## 3. P0 — Calendar correctness and functionality

The current full calendar (`exam-calendar-view.tsx`) still uses a module-level `TODAY_ISO`, fixed `MONTHS` and `WEEKS` arrays around December 2026/January 2027, and bounded navigation. The dashboard mini calendar was already improved; reuse its shared date utilities rather than duplicating date arithmetic.

- Replace fixed arrays with dynamic IST month/week/agenda calculations using `src/lib/dates.ts` or tested extensions.
- Use a server-provided, consistent current IST date for initial render and handle midnight changes without hydration mismatch. Support arbitrary previous/next months and weeks, year boundaries, leap years, correct Today action and stable selection.
- Use real date-range queries and relevant event categories/authority filters before display. The repository currently sorts ascending and limits all events to 200; avoid old events starving upcoming events. Use bounded date windows and pagination where appropriate, including loading/error states.
- Preserve filter and view state in validated URL parameters; back/forward and refresh must restore the view. No private data in URL.
- Distinguish official confirmed dates, tentative dates, deadlines and unknown dates. No invented start/end time or duration.
- Current clash detection defaults missing start times to midnight and missing end times to +120 minutes. Replace this with confirmed overlap only when both intervals are valid; present possible same-day conflicts separately when times are unknown. Respect cancelled/postponed events, overlapping intervals, adjacent endpoints and differing days.
- Review calendar event mapper for fabricated authority/status fallbacks, empty recruitment IDs and incorrect links. Do not turn a missing field into a fact.
- Validate official links and make the event drawer usable with keyboard, screen readers and mobile safe areas. Show tracking actions only for valid supported IDs, with appropriate guest sign-in/onboarding guidance and actual persistence.
- Repair `.ics` generation where necessary: RFC 5545 escaping, CRLF, byte-safe line folding, stable UID, DTSTAMP, valid dates/times, UTC timed values or valid timezone definition, all-day semantics, cancellation/tentative status where supported, no header injection from source text/URLs. Do not invent missing end times. Export the explicitly selected/filtered event scope and clearly state it. Test exported files with a parser or calendar import; report what was actually checked.

## 4. Macro layout — Exam calendar

Design the calendar as the signature screen: one compact header with Today, previous/next, month/year, view switch and Filters; a restrained legend; calendar or agenda as the main object; a small upcoming-events region only if useful.

- Desktop: spacious readable seven-column month grid with weekday headings, compact event rows and an accessible overflow affordance. Week and agenda views serve task needs; do not build fake time slots for untimed events.
- Tablet: preserve calendar readability; allow an agenda-first layout if necessary.
- Mobile: default to readable agenda/date-grouped list on narrow screens, optional compact month view; no squeezed event labels. Provide clear date navigation and filter sheet with applied state and reset.
- Use semantic color plus text/icon labels, not color alone. Show deadlines and exam events distinctly. No fake status dots or decorative gradients. Preserve safe areas and focus restoration.

## 5. Macro layout — Exam directory and exam hub

**Directory `/exams`:** compact page heading, search and authority/status filters where data supports them, real result count, scannable list or table on desktop and stacked list on mobile. Show title, board, known next milestone, available resources, and a clear View exam action. Tracking is secondary and account-aware. No guessed cut-offs or dates. Use stable sorting and proper server pagination if the collection exceeds a page; existing repository has a 50-hub cap.

**Detail `/exams/[slug]`:** clear title and official authority, current state, next confirmed milestone, direct official/source and related recruitment links when available. Organize real content into Overview, Important dates, Exam pattern, Syllabus, Previous papers, Updates and Historical cut-offs only when supported. Use an accessible section nav, readable data tables and inline empty states. Avoid multiple competing CTAs, empty card grids and repeated title/description.

- Check `hub.recruitmentId` before tracking: some genuine exam hubs have no associated recruitment. Never mutate with an empty ID. Preserve existing validated identity contracts; if supporting standalone exam tracking needs a schema/API change, document it as a blocker or explicit targeted change, not a silent fake association.
- Related papers, notices and syllabus must belong to the correct exam identity; never match unrelated recruitment based only on similar title.
- Show unknown cutoffs, exam pattern and milestones honestly. Distinguish official historical figures from predictions. No generated filler.

## 6. Preparation hub and libraries

**`/preparation`:** make the next useful action prominent. For signed-in onboarded users, show genuinely tracked exams, saved/recent resources and persisted progress; for guests, show public exam resources and a modest sign-in action. Never call generic exam hubs "My tracked exams" or display fake study metrics. Avoid layout jumping while session/progress hydrates.

**`/preparation/syllabus`:** compact searchable library with board filter, meaningful resource date/version only when known, official PDF and detail links. Provide a clear empty state if official syllabus is unavailable. Do not create fake syllabus records to fill the UI. Verify source and correct exam relationship before surfacing records. If official ingestion work is required, scope it narrowly and document separately; no destructive database changes.

**`/preparation/syllabus/[slug]`:** readable syllabus document with heading, exam/stage, official PDF, topic structure and a compact progress indicator based on actual persisted topic IDs. Use expandable sections only where justified; support long Gujarati labels. Guest browsing must not silently create private progress; sign-in guidance and disabled/pending/error states must be honest. Keep progress consistent after refresh, mutation failure and account switch. Inspect current progress API and provider before edits.

**`/preparation/papers`:** compact searchable resource table on wide screens, readable stacked rows on mobile. Show exam, verified year, paper/stage, authority, PDF and answer key only when present. Use URL-driven filters and stable sorting. Existing repository caps papers at 100 and syllabi at 50: prevent misleading full-catalog counts or filtering only the first page; use server pagination and full-scope filtering where needed. Use reliable IDs for save/recent actions, not inconsistent slug/ID mixtures. Never provide dead PDF buttons or fabricated links.

## 7. Micro design and shared quality

- Use existing semantic tokens, Geist Sans, Noto Sans Gujarati and tabular numerals; no new palette, excessive serif, uppercase eyebrow labels or decorative cards.
- Use compact toolbars, hairline rows, readable text and consistent primary/secondary actions. One dominant task per screen. Avoid giant empty panels and redundant badges.
- 16px mobile inputs, 44px touch targets, correct hover/pressed/focus/disabled/loading states; visible focus, reduced motion and no layout-property animation.
- Localize labels, date formats, empty states, ARIA names and feedback in English/Gujarati. Retain original official titles; do not invent translations of notices. Use unknown values consistently.
- Responsive layout must work with the existing sidebar, bottom nav, header, browser zoom and safe areas. Never hide genuine clipping with overflow rules; scrollable regions must be intentional and keyboard reachable.
- No raw user-specific bulk API exposure, public personalized caching, auth bypass or production mock fallback. Use server-only queries and minimal typed view models. Preserve current CSRF, auth and ownership checks.
- No new features beyond the stated screens, no landing page, no paid services, no unnecessary packages. Keep ₹0 monthly infrastructure budget.

## 8. Acceptance tests and visual evidence

Add focused regression tests (suggested `src/server/__tests__/phase11-7-exams-preparation.test.ts`) for IST/date arithmetic, range filters, current month/week, December-to-January/leap-year transitions, clash classification, ICS correctness, invalid/empty IDs, official links, resource counts, guest access and persisted progress contracts. Test with isolated DB fixtures, never production writes. If large fixture catalogs are required, use a clearly isolated test environment; never publish sample data to production.

Test real public routes plus actual authorized workspace interactions when credentials are available. Verify search, filters, pagination, back/forward, links, drawers, keyboard, focus, reduced motion, zoom, touch targets, loading/empty/error states and slow network/CPU. Run light/dark and English/Gujarati at 320, 360, 390, 430, 768, 1024, 1280, 1440 and 1920px, plus landscape 640x360. Include long titles and real empty syllabus state. Inspect screenshots visually; zero overflow alone is not a quality pass.

Use Hallmark `sloplint --scope app --render --kept` with supported local flags and Impeccable applicable checks. Resolve Floor failures and record justified Reflex waivers. Phase 11.6 had a blocked Impeccable binary and missing Puppeteer render tier; use official supported free tooling if safely available, otherwise record these as not run and provide independent Playwright visual checks. Do not label manual alternatives as successful skill execution. Report actual output and tool versions. Run Unslop passes and Hairline checks with concrete evidence.

Run `bun run arch:check`, `bunx prisma generate`, `bunx next typegen`, `bunx tsc --noEmit`, `bun run lint`, `bun test`, `bun run build`, and required CI. Preserve prior security/dependency gates. Do not modify tests merely to get green results. Authenticated OAuth, two-account isolation and live dashboard verification remain pending owner participation; do not claim them completed without evidence.

## 9. Deliverables and stop condition

- `docs/redesign/12-exams-preparation.md`: baseline issues, macro decisions, file-level changes, data limitations, verified UI workflows, skill-by-skill evidence, test results, remaining blockers.
- `docs/redesign/screenshots/phase-11.7/`: before/after directory, calendar month/week/agenda, event drawer, exam detail, preparation, syllabus empty/populated where real data exists, papers; capture desktop and mobile plus representative dark/Gujarati/tablet. No PII in committed screenshots.
- Record remaining Phase 11.6 visual issues (duplicate phrases inside original source titles, publication-date provenance) without changing official facts or expanding this phase unnecessarily.
- Commit and push scoped changes to `main`; report exact SHA and CI URL/conclusion. Do not self-award a perfect score. Report unverified functions and blockers separately.

Stop after Phase 11.7. Phase 11.8 will cover Personal Workspace (applications, saved resources, notifications, documents, profile and settings).
