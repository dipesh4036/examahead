# ExamAhead — Phase 11.11: Final Design & Quality Audit

Repository: `dipesh4036/examahead`  
Verified baseline: `4da4a7a743fd3d760a7e32423163a8e05a9558a4`  
Design direction: Modern Academic Workbench — Forest & Brass  
Scope: final whole-app refinement, correctness, accessibility, interaction, and measured quality. Target a polished 9.5/10 experience, but do not self-certify a score or declare untested gates passed.

## 1. Mandatory design workflow (every task)

Read `AGENTS.md`, `PRODUCT.md`, `DESIGN.md`, `ARCHITECTURE.md`, `skills-lock.json`, `docs/redesign/design-skill-workflow.md`, and the earlier audit reports, especially `15-responsive-accessibility.md` and `phase-11.10-matrix.json`. Read the actual installed skill instructions and relevant reference files before editing.

- **Hallmark:** app-scope art direction, visual hierarchy, token discipline, craftsmanship, sloplint and kept-component wiring review.
- **Astryx:** component anatomy, states, consistent semantics and accessible interactions. Reference only; retain shadcn/Base UI.
- **21st:** discover appropriate professional dashboard, calendar, table, navigation and form patterns using permitted reference tooling. Adapt patterns, not branding. Record references and rationale. Do not introduce paid services or hosted generation.
- **Unslop:** perform its ordered refinement passes, including spacing, color, iconography, copy, typography, layout, details, visuals and motion. Remove unnecessary decorative elements and repeated content.
- **Hairline UI:** apply all seven installed repair skills (`fix-mobile`, `fix-dark-leaks`, `fix-scroll`, `fix-buttons`, `fix-ui-lag`, `fix-3g`, `fix-ai-tells`); verify recorded SHA-256 hashes and demonstrate relevant results.
- **Impeccable:** Operate for work surfaces, Read for official notices and detail pages, critique/audit/adapt and accessibility checks. If the CLI remains blocked, document the exact error and use its reference-driven manual workflow without claiming a CLI pass.
- **Stageshow:** retain its pinned installation; reserve actual product walkthrough production for Phase 11.12. Do not replace functioning UI with showcase mockups.

Preserve the permanent instructions in `AGENTS.md`. Check installed versions against locks; reinstall only missing or damaged skills from the already documented verified sources. Do not upgrade all skills or add runtime dependencies without a justified need. Record distinct evidence for each skill, not a single generic statement covering all of them.

## 2. Independent audit findings — must resolve first

These findings are based on the committed Phase 11.10 code, machine-readable evidence and actual screenshots. Reproduce before changing anything.

### P0 — Accessibility report does not establish a clean pass

`docs/redesign/phase-11.10-matrix.json` contains 85 rows but **10 serious axe violations**, all `label-content-name-mismatch`:

- Populated desktop dashboard (English/light, dark and Gujarati captures).
- Desktop `/me/applications`, `/me/saved`, `/me/notifications`, `/me/documents`, `/me/profile`, `/settings`.
- Desktop `/admin/data-health`.

Inspect axe node selectors, accessible names and rendered labels; the repeated authenticated-shell failure may be shared, but identify the actual root cause rather than guessing. Check `app-sidebar.tsx`, `app-header.tsx`, shared buttons, profile controls, icons and tooltips. Fix using visible labels, accessible names and proper semantics. Do not hide meaningful content or disable axe rules to make the results green.

The report's claim of zero accessibility issues is not supported by the committed matrix. Recapture the matrix after the final build and ensure the exact audited commit is recorded. Require zero unresolved WCAG A/AA violations in the automated matrix and document manual checks separately; do not claim full WCAG conformance from axe alone.

### P0 — Populated application capture is empty

`docs/redesign/screenshots/phase-11.10/applications-populated-390-mobile.png` shows “No applications tracked yet.” Investigate the fixture, database relationships, API response, session identity, provider hydration and screenshot timing. This could be a fixture or readiness problem rather than a product defect.

Assert at least one seeded application ID/title is visible before taking populated screenshots, and independently test the genuinely empty state. Fix any real hydration or ownership problem. Test persisted mutations and reloads. Do not add a production authentication bypass.

### P0 — Performance evidence is incomplete

All 85 committed matrix rows have `lcpMs: null`. The current harness uses `performance.getEntriesByType()` for LCP/layout shifts, which does not reliably collect these observer-only entry types. Report unmeasured values as unavailable, never as zero or passed.

Use buffered `PerformanceObserver` registered before navigation or an established web-vitals measurement approach. Measure actual LCP and CLS; measure interaction latency with meaningful interactions and supported Event Timing/INP instrumentation. Distinguish local lab tests from field Core Web Vitals. Record tool versions, viewport, CPU/network settings, sample counts and actual results.

### P0 — Admin verification integrity

`src/app/api/admin/data-health/route.ts` now blocks missing source/document evidence and unresolved issues, but it still allows `VERIFIED` based on source presence plus zero open issues. `reviewedBy` is returned in the response without demonstrating persisted audit history. A source URL is not proof of field accuracy.

Review the existing provenance schema, verification issues and extraction workflow. Require explicit evidence-backed review of critical fields and verified document identity; keep unsupported fields unknown. Persist reviewer identity, timestamp, evidence references and revision reviewed using existing models where possible. Prevent stale/concurrent reviews from overriding changed data using an atomic transaction or conditional revision check. Do not auto-resolve issues or promote a record merely to clear the dashboard. Use an honest needs-review state when adequate evidence is unavailable. No destructive changes to live data without owner approval.

## 3. Macro visual hierarchy — make the app genuinely polished

Keep the established brand and semantic design system. Do not simply rerun lint or add arbitrary decorative components. First capture before screenshots and inspect the rendered app; make targeted, meaningful changes.

### Main dashboard (`src/features/dashboard/components/`)

The populated desktop screenshot shows an oversized Priority Deadlines panel on the left, a much shorter eligibility panel on the right, and a large unused area below it; the rest of the dashboard is pushed below the fold. Mobile shows little beyond the deadline list.

- Establish a clear compact page heading, date/context and primary actions. Remove unnecessary copy and visual repetition.
- Put urgent tasks and actionable personal eligibility prominently in the first viewport. Show the top 3 urgent deadlines by default with a clear link to the full list/calendar. Preserve counts, ordering, today/overdue semantics and source verification.
- Use compact deadline rows: title, authority/ad number, date, status and one clear detail action. Avoid repeated large row padding and duplicate labels.
- Avoid three independent, equally sized card rows that waste vertical space. Compose a balanced 12-column or two-column workbench using content-driven height and meaningful section order. On mobile, show the eligibility summary and urgent actions early without horizontal overflow. Verify full-page as well as first-viewport screenshots.
- Keep recommendations, updates, applications, preparation and calendar useful and discoverable. Do not hide important information permanently or invent personalization, completion percentages, counts or activity graphs.
- Handle guest redirects, incomplete profile, no urgent dates, all-unknown eligibility, failed workspace loads and genuinely empty states.

### Application shell

Review `application-shell.tsx`, `app-sidebar.tsx`, `app-header.tsx`, `mobile-navigation.tsx`, navigation config and page primitives. Verify sidebar scroll, sticky header, active states, breadcrumbs, mobile More sheet, keyboard focus and route capability separation. Refine spacing and density, especially 320px and short landscape. Keep one shared shell and one navigation configuration. Do not regress middleware/proxy, DAL or server-side authorization.

### Recruitment, updates and preparation

- Review list and detail screens in both locales. Make long Gujarati/English titles readable and preserve original official title/provenance on detail pages.
- Remove repeated identical descriptions/titles in display only where safely identified; never rewrite official facts or combine distinct notices. Preparation hub labels should describe an exam rather than repeat an entire question-paper filename where verified exam identity exists. Distinguish archived paper-only resources from current exam hubs.
- Verify that server-side pagination, filters, totals and URL state are correct across multiple pages; no second client slice of an already paginated server response. Use stable sorting, accurate result counts and sensible empty states.
- On calendar mobile, `calendar-390-mobile.png` shows Month selected while rendering an agenda list. Make the effective rendered view agree with the selected control and URL. Either support a usable month view or default to Agenda with its correct selected state; never silently label an agenda as Month. Test breakpoint changes, Today, previous/next, year transitions, event details and .ics export.
- Clearly separate official publication dates, application deadlines and exam dates. Do not imply that missing or unverified data is confirmed.

### Workspace, authentication and admin

Review populated and empty applications (table, Kanban, mobile), saved resources, notifications, document checklist, profile, settings, every onboarding step, login/error states and admin health. Keep forms compact and grouped by task, errors beside fields, primary actions reachable, and confirmation dialogs limited to meaningful actions. Ensure unknown profile category/domicile/languages stay unknown until explicitly selected. Verify persisted data, including profile drafts on failed save. Admin summary must distinguish actual healthy sources, stale or failed runs, capped previews and pending review counts.

## 4. Micro quality pass — all shared components

Audit existing tokens and primitives rather than importing a second design system. Preserve Forest & Brass and EN/GU type support. Use semantic surface, text, border, selected, warning and danger tokens. Validate real rendered contrast in light/dark modes and all interactive states. Use restrained hairline separators, meaningful hierarchy, consistent 4px spacing scale, appropriately sized icons, and predictable focus and pressed states.

Inspect buttons, inputs, selects, tabs, badges, table headers/rows, dialogs, popovers, sheets, tooltips, date picker, pagination, empty/error/skeleton states, links and navigation. Standardize sizes; 44px touch targets where feasible, WCAG 2.5.8 minimum or valid documented exceptions, and 16px mobile input text. Eliminate unnecessary nested cards, all-caps kickers, duplicate icons, repeated status chips, raw enums, dev jargon, decorative filler, and visual clutter. Support reduced motion, 200% text zoom and 400% reflow; ensure focus is not hidden behind sticky bars. Do not use global overflow clipping to conceal an inaccessible control or truncated content.

## 5. End-to-end audit matrix and test harness

Improve `scripts/audit-phase-11-10.mjs` or create `scripts/audit-phase-11-11.mjs`. Make the audit reproducible from documented commands with pinned dev tooling; no paid test service. Run the production build in an isolated local/staging environment using a dedicated disposable test database/branch. Never seed or delete fixtures in the production database; verify isolation, clean up only exact fixture IDs, and redact credentials/session tokens/PII.

Required route coverage: all actual page routes in the repository, including each update category, representative existing detail slugs, calendar views, syllabus/papers and preparation, every personal workspace route, auth/error, all onboarding steps, admin, not-found/error boundaries, and dev-only design-system behavior. Discover the route inventory from code rather than assuming a fixed number.

Cover guest, empty authenticated user, populated user A, populated user B, incomplete onboarding and admin states. Use real test database sessions only in isolated harnesses, without weakening production auth. Seed meaningful application, bookmark, notification, document and progress records with explicit expected values. Assert correct route, HTTP status, identity, visible fixture data and ready-state completion before axe/metrics/screenshot capture. Verify unauthenticated redirects separately; a redirected login page cannot count as a passed dashboard test.

Responsive widths: 320, 360, 390, 430, 640×360 landscape, 768, 1024, 1280, 1440, 1920 and 2560. Test representative high-risk routes across all widths and cover every route at desktop and mobile minimum; include EN/GU, light/dark/system, reduced motion, long content and zoom. Record the actual coverage matrix and explain omissions. Run Chromium plus Firefox and WebKit when locally available; document any unavailable engine as BLOCKED, not PASS. Emulation does not equal physical-device testing.

Automated axe: retain applicable WCAG 2.2 A/AA and earlier tags; include rule IDs, impact, node selectors and failure summaries. Check one meaningful h1, main landmarks, accessible names, form labels, contrast, keyboard-only flows, focus trap/restoration, skip links, mobile navigation, screen reader reading order where available, no focus obscuration, and announcements for async updates. Keep manual checks separate from automated checks. Do not treat a static CSS detector as visual validation.

Verify every interactive workflow: search/filter/pagination/back/forward, calendar view and export, bookmarking, tracking, application notes/stage, notification read/unread, profile and preferences save, onboarding validation, admin retry and evidence review. Test failed requests and slow responses; pending UI must not flash false empty states, double-submit or falsely report success. Test authentication expiry and account switching, cross-account GET/PATCH/DELETE/POST authorization, and admin rejection using isolated fixtures. Test cross-account state isolation after actual OAuth separately with owner participation.

## 6. Performance and security regression gates

Measure production-like performance with a repeatable local lab profile, including mobile network throttling and CPU slowdown; test multiple runs and report medians and ranges. Targets: LCP <= 2.5s, CLS <= 0.1, measured INP/representative interaction responsiveness <= 200ms where valid, Lighthouse performance >=90 and accessibility >=95 on selected representative routes. Do not claim field p75 data from local tests. If measurements are unavailable or targets are missed, report the gap and fix what is practical. Avoid unnecessary client bundles, duplicate fetches, blocking fonts or gratuitous animations. Preserve user-scoped data and correct loading/error semantics.

Run `bun run arch:check`, Prisma generation, `next typegen`, `tsc --noEmit`, `bun run lint`, `bun test`, `bun run build` and the committed CI workflow. Audit actual dependency graph/lockfile and report unresolved high/critical findings. Do not suppress failures. Verify same-origin checks, authorization, route guards, rate limits and official links. Limit security fixes to demonstrated defects; do not undertake another broad backend rewrite during final polish.

## 7. Deliverables and evidence

Create `docs/redesign/16-final-design-quality-audit.md` with:

1. Verified baseline and exact final commit/build identifier used for captures.
2. Root cause, file-level fix, regression test and result for each P0/P1 finding above.
3. Separate skill-by-surface evidence for Hallmark, Astryx, 21st, Unslop, Hairline UI and Impeccable; include actual commands and reference sources, justified waivers and blockers. Stageshow is deferred, not falsely applied.
4. Before/after full-page and viewport screenshots for dashboard desktop/mobile/EN/GU/dark, calendar selected views, populated/empty workspace, job list/detail, updates, preparation, login/onboarding/admin. Save under `docs/redesign/screenshots/phase-11.11/`; use synthetic nonpersonal data and label fixtures in the report.
5. Machine-readable `docs/redesign/phase-11.11-matrix.json`: route, expected/actual URL/status, viewport, locale, theme, session type, fixture assertions, metrics, axe violations, console errors, and PASS/FAIL/BLOCKED. Regenerate after the final fixes; stale evidence is not acceptable.
6. Measured performance report, interaction/regression results, security review, and concise owner-only checklist.
7. Clear launch recommendation (GO / CONDITIONAL GO / NO-GO) with justification. Distinguish implementation completion, synthetic testing, live OAuth testing and physical-device checks.

Commit and push the verified changes to `main` using the project's existing workflow. Provide commit SHA, CI run URL and actual final CI status, test totals, screenshot paths, matrix totals including all axe impacts, and outstanding issues. No fabricated test results or self-awarded perfect score.

## 8. Constraints and next phase

- Monthly infrastructure budget ₹0. Keep current Next.js/Bun/Tailwind/shadcn/Base UI/Neon stack.
- Preserve working features, public URLs, data accuracy, privacy and access controls. No destructive production DB work, secrets in git, mock production records, or test auth bypass.
- No new unrelated features, landing page or showcase video in this phase.
- Real Google OAuth, two-account live browser isolation and physical VoiceOver/TalkBack remain owner-action gates unless actually performed. Do not request or expose credential values in chat or screenshots.
- Phase 11.12 (Stageshow product walkthrough) starts after this final audit is independently reviewed; unresolved launch blockers must stay visible even if showcase work proceeds separately.
