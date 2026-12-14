# ExamAhead — Phase 11.5: Main Dashboard Redesign

Baseline: `2bd1f436dd7aaa8a443d754a67b5124c4ebd5d79`  
Repository: `dipesh4036/examahead`  
Scope: `/dashboard` and the shared primitives strictly required by it.  
Direction: Modern Academic Workbench / refined Forest & Brass.  
Goal: A genuinely professional, task-oriented dashboard that works across devices and displays trustworthy, actionable information.

## 1. Mandatory preparation and skill usage

- Read `AGENTS.md`, `PRODUCT.md`, `DESIGN.md`, `ARCHITECTURE.md`, `skills-lock.json`, and redesign reports 01–09. Read the installed Next.js documentation before changing framework conventions.
- Locate the installed pinned Hallmark, Impeccable and Stageshow skills. Read the actual SKILL.md and relevant references; do not silently upgrade or change their settings.
- Impeccable: use Operate mode. Run context once; read new-work, operate, layout, craft-floor, adapt, harden, critique and audit as applicable. If the launcher fails, document the limitation and follow the skill's direct-reading fallback. Do not claim a command ran if it did not.
- Hallmark: full redesign, app scope. Read redesign, flow (app screens), gates, craft, interaction-and-states, responsive and dark-mode references as needed. Preserve real content and functional wiring; no marketing hero. Capture baseline, document file plan, run before/after `sloplint --render` with app scope and local URLs when available, fix Floor failures and document justified waivers. Follow the skill's render workflow, not just source lint.
- Stageshow: understand framing and visual hierarchy, but do not insert faux UI, cursor animations or marketing illustrations into the real dashboard. Product walkthrough remains Phase 11.12.
- Inspect baseline authenticated dashboard screenshots if accessible. If OAuth is unavailable, build a development/test-only component fixture with clearly labeled synthetic data, isolated from production routes and APIs. Capture this separately; never represent it as a live authenticated dashboard. Actual OAuth remains an owner-assisted acceptance gate.
- Begin with a file-level plan and Hallmark Picks block. Keep existing navigation, session checks, callbacks, links, test hooks and working feature behavior. No deleting files/routes or replacing entire component trees without explicit approval.

## 2. Design objective and concrete layout

The dashboard should answer within seconds: What should I do next? Which recruitments are relevant? What is due soon? What has changed? How is my preparation progressing?

Use a compact task-first heading and real IST date. No oversized decorative welcome banner, eyebrow, card-wall of meaningless metrics or invented trend arrows. The signature object is a prioritized deadline/action queue. Preserve the current phase 11.3 palette and tokens; improve surface balance, typography and contrast using existing semantic roles. Keep brand accents restrained. Do not randomly change colors on individual components or re-redesign the global shell.

Desktop (1024+):
- Compact heading: Overview, optional actual name, date, primary Discover jobs action, secondary calendar link.
- Priority section: upcoming actionable deadlines as a readable list/table; adjacent eligibility summary and profile completion action if appropriate. Use approximately 8:4 or 7:5 grid, choosing by actual available content width, not just viewport.
- Main section: relevant opportunities and a compact upcoming-event agenda. Use a month view only if it remains useful and legible; never force a large calendar into a small column.
- Lower section: recent official updates and personal application/preparation progress. Keep section headers consistent and actions aligned.
- Cap readable content width; avoid huge gaps at 1920px. Use existing PageContainer, SectionHeader and Toolbar where suitable. Avoid nested cards; use dividers and restrained elevation.

Tablet (768–1023): compact rail already provided by shell; use one or two columns according to actual content width. No cramped split tables.

Mobile (320–767): one column, priority queue first, then eligibility, relevant jobs, upcoming events, updates, applications/preparation. Shorten explanatory copy, not critical information. Use 44px touch targets, safe area clearance, compact rows with wrapped Gujarati titles. Avoid horizontal page scrolling, clipped actions, sticky overlays covering content or tall introductory blocks. Test 320px, landscape and zoom. Prefer inline actions and useful disclosure over excessive modal dialogs.

## 3. File-level implementation targets and known code findings

Inspect and update existing owners rather than introducing parallel dashboards:

- `src/app/(workspace)/dashboard/page.tsx`: actual server loader and authorization; review mapping, source counts, filters, sorting and limits. Keep ProtectedGate/DAL enforcement before private reads. Do not share personalized data via public caches.
- `src/features/dashboard/components/dashboard-view.tsx`: compose a coherent responsive dashboard and typed data contract. Keep ApplicationShell compatibility and do not duplicate providers.
- `welcome-banner.tsx`: remove hardcoded `Tuesday, 08 Dec 2026` / Gujarati equivalent; derive real Asia/Kolkata date from shared date utility. Replace decorative banner with concise task-oriented heading. No invented name or profile state.
- `upcoming-deadlines-panel.tsx`: prioritize actual actionable deadlines by date, not repository ordering. Verify date and kind. Show due today/soon with accessible text and genuine official links. Never treat missing dates as today or expose closed/cancelled notices as actionable.
- `eligibility-overview.tsx`: remove production mock/default counts (`DEFAULT_SUMMARY`) where used. Use genuine scoped counts, preserve needs-verification semantics and profile incompleteness. Clicking a count must navigate to a matching jobs filter; if not supported, use a truthful alternative and document it. Never label a sampled count as a full-market total.
- `recommended-jobs.tsx`: replace 'mock posts' copy. Review existing selection/dialog/bookmark behavior. Prioritize open actionable jobs with verified eligibility, then explicitly labeled needs-verification jobs where appropriate; do not present arbitrary first 10 rows as personalized recommendations. Preserve official notice access and use canonical `/jobs/[slug]` deep links, not unresolved IDs. Show known metadata; collapse redundant unknowns into one explanatory line. Do not coerce null vacancies to string `null`.
- `exam-calendar.tsx`: remove fixed MONTHS/date assumptions, `selectedIso = 2026-12-11`, and `isToday = 2026-12-08`. Generate current IST month and selected day, handle year transitions, event sorting, tentative/cancelled status, locale, keyboard and touch access. Prefer compact agenda on small screens; link full calendar.
- `latest-updates.tsx`: map actual categories correctly. Current loader maps every non-admit/result/answer-key category to corrigendum. Preserve new recruitment, exam schedule, document verification and other kinds. No fake unread counts; use actual user state. Replace placeholder anchors with real detail routes where supported; avoid duplicated source title/summary.
- `applications-overview.tsx`: use only persisted current-user application data and correct stage labels. No mock or double-counted appliedIds; reconcile if needed. Link tracker. Clear empty, loading and error states.
- `preparation-overview.tsx`: existing loader maps first four exam hubs as followed exams; use actual current-user followed resources/progress if available, otherwise label accurately as available exams. Never fabricate following, syllabus or completion data.
- `src/features/dashboard/types.ts`, focused contexts and `src/server/repositories/recruitment-repository.ts`: only targeted changes required for typed, accurate dashboard data. Review repository cap of 100 and current notice exclusions. Reuse current server-side classification and handle en-dash OPT – OUT variants in dashboard selection; do not implement the full Jobs pagination/filter overhaul here (Phase 11.6). Document any shared data correction and test it.

Before editing, resolve each component's real file path and inspect its full data flow. Do not assume the above observations are exhaustive.

## 4. Data accuracy and API/security boundaries

- Build a typed server-side dashboard read model if needed; keep DB access server-only. Reuse existing repository and DAL architecture and the focused providers from Phase 10.4.
- Scope eligibility counts to a clearly defined, consistently filtered set. Do not quietly use first 100 records for a global metric. Either query the correct full scope with bounded processing, or explicitly label the limited scope and link to full results.
- Sort by actual deadlines, compare IST calendar dates, handle today/expired/unknown, and distinguish official confirmation from extraction/needs review. Never invent a deadline, vacancy, fee, salary, exam date, progress percentage or personal recommendation.
- Preserve original official notice title and source links. Do not translate factual data by guessing. Use bilingual UI labels and preserve original notice language where no trusted translation exists.
- Respect user isolation, server-side authorization, CSRF, rate limiting, and current mutation contracts. Do not create raw public JSON endpoints or client-side encryption as a substitute for authorization. No production mocks, fake auth, or localStorage of sensitive candidate data.
- Use actual bookmarked/application/followed data and distinguish empty, unavailable and loading states. Preserve optimistic mutation rollback and error feedback. Avoid duplicate data fetches and per-row queries; query only what the dashboard needs.

## 5. Component design and accessibility

- Use Geist Sans and Noto Sans Gujarati for operational content, fixed rem hierarchy and tabular numerals where useful. Use Instrument Serif sparingly per DESIGN.md. No tracked uppercase labels, fake logos, gratuitous illustrations or gradient cards.
- Consistent status tokens and labels: do not encode status by color alone. Brass is not a universal highlight. Use forest primary and neutral surfaces; keep focus indicators visible.
- Every interactive control needs default, hover, active, focus, disabled and loading/error as relevant. Every data region needs honest loading, empty, error and populated states. Preserve keyboard navigation, headings, landmarks and reduced motion.
- Use actual links for navigation and buttons for actions. All icon-only controls have accessible names. Avoid clipping Gujarati text or arbitrary truncation of critical details. No `transition: all`, animated layout dimensions or new animation dependencies.
- Use responsive lists/tables with meaningful headers; if a chart adds no decision value, do not add it. No decorative KPI or chart requiring invented data.
- Provide links to all existing jobs, updates, exams/calendar, applications, saved resources and preparation destinations as appropriate. No dead actions or misleading CTAs.

## 6. Verification and acceptance

Run the project's existing checks:
- `bun run arch:check`
- `bunx prisma generate`
- `bunx next typegen`
- `bunx tsc --noEmit`
- `bun run lint`
- `bun test`
- `bun run build`

Add meaningful dashboard regression tests for IST day/year transitions, sorting urgent deadlines, missing/expired dates, notice classification (including unicode dashes), true category mapping, count scope, recommendation ranking, null data, personalized isolation and URL destinations. Test against an isolated test database where required; never use production credentials in CI. Do not alter tests simply to make them pass.

Use actual rendered inspection and Playwright at 320, 360, 390, 430, 768, 1024, 1280, 1440 and 1920px, plus mobile landscape, 200% zoom and keyboard-only. Cover light/dark, English/Gujarati, empty/loading/error/full, long titles and missing data. Verify no overflow, obscured actions, console/page errors, accessible focus, working links and correct state updates. Use representative combinations for screenshots, and document which combinations were actually tested. Run Hallmark app-scope sweep and Impeccable critique/audit; detector output alone is not visual proof. Fix visible problems before claiming done.

Authenticated live visual verification is still pending owner OAuth. If unavailable, report separately from any isolated fixture verification; never bypass production auth or claim authenticated screenshot coverage. No production visual regression or protected-route security regression is acceptable.

## 7. Deliverables

- `docs/redesign/10-main-dashboard.md`: rationale, before/after layout, file-level changes, data provenance and metric scopes, accessibility findings, test results, unresolved blockers.
- `docs/redesign/screenshots/phase-11.5/`: sanitized before/after desktop, mobile, tablet, dark and Gujarati screenshots; label live versus isolated fixture captures explicitly. No personal information in committed screenshots.
- Record Hallmark and Impeccable actual output or blockers, and manual visual review findings. Update DESIGN.md only for deliberate shared component decisions that apply globally; maintain CSS/TS token-sync tests.
- Commit and push scoped verified changes to main. Provide actual commit SHA and CI URL, test counts and clear remaining limitations. Do not self-award a perfect design score.

## 8. Scope constraints

- Phase 11.5 only: no full Jobs/Updates redesign, no landing page, no Stageshow marketing demo, no unrelated features.
- Preserve route URLs, Phase 11.4 shell, existing security and Phase 10.4 engineering improvements.
- No destructive DB operations, new paid service, fabricated data, production demo route or auth bypass.
- Budget ₹0/month.
- Full Jobs/Updates pagination, filter density and duplicate notice text remain Phase 11.6, except targeted shared fixes necessary for accurate dashboard display.
