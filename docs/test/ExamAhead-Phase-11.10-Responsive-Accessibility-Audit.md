# ExamAhead — Phase 11.10: Whole-App Responsive & Accessibility Hardening

Repository: `dipesh4036/examahead`
Baseline: `d5c07080b96b6cac7cec684362308da899e17e38`
Previous successful CI: https://github.com/dipesh4036/examahead/actions/runs/49615147996

## 1. Objective and boundaries

Act as a senior frontend engineer, accessibility specialist, product designer and QA engineer. Improve the entire existing application from macro layout to micro interaction. This is an implementation phase, not just an audit. Fix demonstrated defects without introducing another redesign direction or weakening backend/authentication. Preserve Modern Academic Workbench / Forest & Brass, existing Next.js 16, Tailwind v4, Base UI/shadcn, Neon and Bun stack. No paid tools, unnecessary runtime packages, landing page, new product features or destructive production database operations. Keep public URLs, proxy and authoritative server-side authorization intact. Inspect actual current code and rendered screens before changes.

## 2. Mandatory design skill workflow — every UI task

Read `AGENTS.md`, `PRODUCT.md`, `DESIGN.md`, `ARCHITECTURE.md`, `skills-lock.json`, `docs/redesign/design-skill-workflow.md`, and the previous audit documents (particularly `08-design-system.md`, `11.6.1-retrospective-design-review.md`, `13-personal-workspace.md`, `14-authentication-admin.md`). Preserve the permanent AGENTS.md workflow and Next.js generated blocks. Verify actual installed SKILL.md files and pinned versions; verify Hairline checksums. If missing, restore from the recorded trusted sources and pins, without blindly upgrading or executing unreviewed remote installers. Record availability and any blockers.

- Hallmark (`Nutlope/hallmark`, pinned `04977e15`): app-scope craft, baseline/kept audit, surface hierarchy, token discipline, meaningful visual inspection. Read redesign, flow, craft and relevant gates. Use actual local script options; do not fabricate results.
- Astryx (`meta/astryx`, `983fec7c`): accessible component anatomy, interaction states and consistent props. Reference only; do not replace existing Base UI/shadcn components with Astryx runtime packages.
- Hairline UI: load all seven installed `fix-mobile`, `fix-dark-leaks`, `fix-scroll`, `fix-buttons`, `fix-ui-lag`, `fix-3g`, `fix-ai-tells` skills and run their applicable checks.
- 21st (`21st-dev/skill`, `b4a32b12`): reference discovery and pattern comparison; adapt selected patterns to existing tokens, do not use paid hosted generation or publish private data. Record actual reference and reason for use, or why blocked.
- Unslop (`heydamir/unslop`, `896748a3`): audit, direction, ordered nine-pass refinement; remove visual noise, redundant copy and mechanical spacing, not functional information.
- Impeccable (`pbakaus/impeccable`, `9196bd73`): Operate for work screens; Read for detail screens. Apply audit, adapt, critique, accessibility and craft guidance. If context CLI remains blocked, use local references and explicitly report manual fallback.
- Stageshow (`benjitaylor/skills`, `299140fa`): retain installed skill; reserve actual showcase work for Phase 11.12. No fake app screenshots or decorative entrance animation.

Precedence: factual accuracy, accessibility, security and functional requirements > locked design system > complementary design skills. No competing styles. Read the relevant installed Next.js docs before framework edits. Do not claim five skills were applied simply because files are installed. Document exact per-skill actions and remaining limitations.

## 3. Establish real baseline

Inventory all actual route files and shared components. Run production build/server in a controlled local or isolated test environment. Capture route-appropriate before screenshots, inspect visually, and prioritize P0 (security/data/blocked interaction), P1 (accessibility/responsive), P2 (visual craft), P3 (minor polish). Record device, viewport, locale, theme, session type and state. Never substitute a login redirect screenshot for an authenticated screen. Use deterministic synthetic accounts and disposable test database sessions through existing Auth.js database-session mechanisms; no new production bypasses, leaked session cookies, PII or writes to live accounts. Make the browser audit reproducible (commit a sanitized test harness and instructions). Use two distinct test users and a separate admin. Seed useful nonempty states AND empty states, clearly label test fixture evidence. Remove test sessions/data in the disposable database after tests. If isolated DB is unavailable, report blocked; do not use production as a fixture store.

## 4. Complete route coverage

- Public: `/`, `/jobs`, `/jobs/[slug]`, `/updates`, every seven category routes, `/updates/[slug]`, `/exams`, `/exams/[slug]`, `/exams/calendar` (month/week/agenda/drawer), `/preparation`, `/preparation/syllabus`, `/preparation/syllabus/[slug]`, `/preparation/papers`.
- Auth: `/login`, `/auth/error`, all five `/onboarding` steps including validation, review and completion.
- Workspace: `/dashboard`, `/me/applications` (table/kanban/mobile), `/me/saved` (all resource tabs), `/me/notifications`, `/me/documents`, `/me/profile`, `/settings`.
- Admin: `/admin/data-health`, all actual implemented actions and confirmations.
- Unknown slug/404, loading and recoverable errors; design-system dev route only; existing API access rules. Verify production `/design-system` remains guarded.

Use actual real record slugs where available and isolated fixture slugs for otherwise empty resource types. Distinguish unsupported live data from seeded test coverage.

## 5. Macro layout and responsive system

Test widths 320, 360, 375, 390, 430, 640, 768, 820, 1024, 1280, 1440, 1920 and 2560px; include landscape 640x360, tablet portrait/landscape and short-height desktop. Use Chromium, Firefox and WebKit where available; include mobile touch emulation and actual iOS/Android owner checks if feasible. Record unavailable browser engines, not inferred passes. Use a full route sweep at minimum 320, 390, 768, 1024, 1440, 1920 and a targeted boundary sweep at the additional widths; cover light/dark and EN/GU on every route family, and all interactive critical flows in both locales. Avoid unnecessary combinatorial screenshots while recording complete tested combinations.

Inspect and fix `src/components/layout/application-shell.tsx`, `app-header.tsx`, `app-sidebar.tsx`, `mobile-navigation.tsx`, `primitives.tsx`, `theme-toggle.tsx`, `src/app/globals.css` and feature components:
- No document-level horizontal overflow, hidden content, overlapping controls or clipping at any width. Do not mask issues with blanket overflow-hidden. Contain genuinely two-dimensional tables/calendars in labeled local scroll regions with keyboard access or offer mobile alternative.
- Sidebar rail/expanded transitions, stable header/body geometry, correct breadcrumb truncation, long Gujarati names, no duplicate nav, no header wordmark collision. Preserve Phase 11.9 fixed mobile header.
- Correct safe-area padding and bottom nav space, including focused controls, sticky CTA, toast, modal and mobile keyboard. Use dvh with fallback; no nested scroll traps, no double scrollbars, no unexpected background scroll.
- Keep consistent density; no large empty gaps or card nesting. At 320–430px show meaningful content sooner; compact filters via progressive disclosure, retain every filter and show active count. On wide displays use sensible content widths for reading, denser tables where useful, not giant stretched forms.
- Use fluid content columns with min-width:0 and breakpoints, fixed rem type scale, adequate Gujarati line-height and wrapping. No clipping at 200% browser zoom; test 400% reflow equivalent to 320 CSS px. Long words, advertisement numbers, URLs and large numeric values must not break layout.

## 6. Screen-specific carried-forward findings

These are independently observed or code-derived from prior commits. Reproduce and fix if still present; report if already fixed with evidence.

- Calendar mobile: previous 390px screenshot placed the first agenda event near the bottom after two summaries and oversized filters. Compact toolbar and collapse optional filters; prioritize next actual event. Distinguish exam date from application deadline, tentative and postponed events. Retain URL state, dynamic IST, clash detection and RFC 5545 export.
- Preparation and updates: earlier screenshots show repeated source-title text, exam hubs named like question-paper documents, and conflicting displayed paper years vs historical dates in titles. Do not infer or rewrite official facts. Normalize exact repeated text only where unambiguous, preserve original source title/detail, show verified document type/date/year or unknown, flag uncertain records; do not promote a paper into a confirmed upcoming exam.
- Applications: earlier empty mobile state was below the fold after zero metrics and a tall filter form. Prioritize honest empty state with discover action; keep compact nonempty table/Kanban workflows, manual vs official status labels and URL filters.
- Profile: prior Phase 11.9 screenshot confirms initial red name error removed. Re-test after hydration, failed save, keyboard and long labels. `src/features/dashboard/context/workspace-api.ts` still defines `EMPTY_PROFILE` with `category: "General"`, `gujaratDomicile: true`, `languages: "Gujarati, English"`; do not present these as user-provided facts during missing/failed hydration. Model unknown/loading separately and block accidental default persistence or misleading eligibility until actual explicit values are loaded/selected. Coordinate types/schema only as needed, preserve existing records, test no silent defaults.
- Main dashboard: capture real synthetic-session `/dashboard` in empty and useful populated states, desktop/mobile/dark/Gujarati. Prior phases did not actually visually verify dashboard; review deadline, recommendation, eligibility, updates, calendar, applications and preparation panels.
- Admin: `src/app/api/admin/data-health/route.ts` currently marks entire recruitment VERIFIED and resolves every issue when source URL exists OR document count is positive. That is not field-level verification. Do not confuse source existence with factual validation. Treat this as a P0 release gate: require reviewed official field evidence and explicit disposition of conflicting issues; use a narrow transaction with authorized reviewer and timestamp/audit trail if feasible, or prevent unsupported VERIFIED transitions and leave NEEDS_REVIEW. Never automatically resolve unrelated issues. Test missing evidence, conflicting evidence, unauthorized requests and valid reviewed case in isolated DB. Preserve real data; no mass approval. Validate retry source code against known source enum. Keep this targeted; no ingestion architecture rewrite. If it needs a separate approved migration, document and fail closed pending that work.

## 7. Micro UI and WCAG 2.2 AA audit

Use WCAG 2.2 AA as target, not a certification claim. Run automated axe-core/Playwright checks if available locally or a reviewed free dev-only dependency, plus manual keyboard and screen-reader checks. Document rules and actual results. Check:
- Correct landmarks, one descriptive H1, logical heading nesting, skip-to-content, descriptive page titles and link text.
- All controls have accessible name, role, value/state; visible label and accessible name align; form labels tied to inputs; required indicators, inline errors with aria-describedby, first-invalid focus, accessible status announcements for pending/success/error. Do not rely on color alone.
- Keyboard Tab/Shift+Tab/Enter/Space/Escape/arrows; visible focus, no traps except managed modal; dialog initial focus and restoration; no focus obscured by sticky elements; accessible tabs, select, accordion, sheet, command search, calendar, table controls and mobile More. Provide non-drag alternative for Kanban.
- Minimum 24x24 CSS px target or valid WCAG spacing exception; prefer 44x44 touch hit areas (not necessarily visual size). Verify actual hit boxes and overlaps, not hidden form inputs flagged mechanically.
- Text contrast >=4.5:1 normal, >=3:1 large, relevant non-text UI/focus contrast >=3:1. Test actual composited surfaces in both themes including hover/disabled distinctions, status badges, charts, borders and overlays. Respect prefers-reduced-motion and forced-colors where supported.
- Set correct lang for English/Gujarati interface and mixed-language official content when known; localize all UI labels, filters, status, empty/error messages and date formatting consistently. Do not translate official titles into invented facts. Verify actual Gujarati screenshots, not merely localStorage value.
- Check 200% text zoom, WCAG text-spacing overrides, reflow, screen-reader reading order and announcements. If VoiceOver/NVDA/manual device testing is unavailable, mark BLOCKED and list exact owner test steps. Automated passes alone do not prove AA compliance.

## 8. Loading, performance and resilience

Apply Hairline fix-3g/fix-ui-lag: test cold load, Slow 3G, 4x CPU throttling, slow API, HTTP 401/403/429/500, empty results, hydration and failed mutations. Distinguish loading/unknown/error from actual zero. Ensure skeleton geometry, no layout jumps, responsive controls, visible retry, correct optimistic rollback and no double-submit. Ensure pagination/filter state works with refresh and back/forward; no stale cross-account data. Verify reduced motion and dark theme first-paint leaks. Measure actual production-like lab LCP/CLS and interaction timings on selected critical flows; target LCP <=2.5s and CLS <=0.1 under documented conditions, report measured failures. Do not call lab measures real-user INP; use available interaction timing and label it. Avoid heavy new JS or animations. Review bundle/network impact before/after.

## 9. Authentication, authorization and functional regression

Keep Phase 11.9 guards, CSRF, quota, rate limit, callback sanitization and route policies. Exercise guest, incomplete onboarding, onboarded, admin, expired session and two synthetic user accounts. Test direct page/API access, resource ownership on read/write, sign-out/account switch, failed mutations, URL callbacks and admin action authorization. Test both populated and empty UI, persisted reload of bookmarks/application stages/notes/notifications/documents/profile and syllabus progress if fixture exists. Confirm guest CTA and onboarding transitions are not dead ends. No private data cached or stored in browser localStorage.

Real interactive Google OAuth remains owner action. Provide exact manual checklist (localhost and deployed callback configuration, Google sign-in, onboarding, logout/re-login, second account isolation). Do not ask owner to share secrets or claim synthetic sessions prove OAuth. Keep this gate BLOCKED if not performed.

## 10. Verification and evidence

Run exact commands and retain outputs: `bun run arch:check`, `bunx prisma generate`, `bunx next typegen`, `bunx tsc --noEmit`, `bun run lint`, `bun test`, `bun run build`, dependency audit against actual lockfile/graph, Hallmark app-scope lint and kept wiring checks using installed script options, Impeccable detector or documented fallback. If Hallmark renderer unavailable, use real Playwright captures and explicitly note renderer/kept checks not run. Do not waive findings without concrete reason. Add meaningful regression tests (`src/server/__tests__/phase11-10-responsive-accessibility.test.ts` where applicable; browser tests for layout/interaction). Avoid tests that just grep strings when functional verification is needed. Run a reproducible browser audit under `scripts/` or existing test directory. No hardcoded success outputs or tests disabled for green CI.

Acceptance targets: zero unresolved P0/P1 defects in tested scope; zero document overflow/overlap, broken routes, console/page errors; zero unresolved automated critical/serious accessibility violations; all essential flows keyboard-operable; accurate semantic state and locale; existing tests pass. List remaining lower severity issues, manual verification limitations and real OAuth gate. A clean screenshot or automated pass is not a perfect accessibility score.

## 11. Deliverables and handoff

Create `docs/redesign/15-responsive-accessibility.md` and a machine-readable route/device/state results matrix (JSON or CSV), with actual screenshots under `docs/redesign/screenshots/phase-11.10/` (no private data). Include before/after comparisons, viewport/browser coverage, light/dark/locale coverage, screenshots of populated dashboard/workspace, issue severity/file:line, exact fixes, automated and manual results, performance conditions, skill evidence matrix (five requested skills plus Impeccable; Stageshow deferred), remaining PASS/FAIL/BLOCKED gates, and owner checklist. Separate synthetic-fixture evidence from live data. Update DESIGN.md only for genuinely shared token or accessibility rules; preserve existing design direction.

Commit and push verified changes to main following existing workflow. Provide final SHA and successful GitHub Actions URL with actual status. Do not claim completion for failed or blocked gates. Do not start Phase 11.11, Phase 11.12 or marketing landing page until review.
