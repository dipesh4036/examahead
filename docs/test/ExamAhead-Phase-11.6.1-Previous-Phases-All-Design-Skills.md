# ExamAhead — Phase 11.6.1: Retrospective Redesign of Phases 11.1–11.5

**Repository:** `dipesh4036/examahead`  
**Last reviewed baseline:** `4e63e8da6ea69717b485d774320a90cb4f040dea` (Phase 11.6 skill-workflow commit)  
**Objective:** Apply Hallmark, Astryx, Hairline UI, 21st and Unslop retrospectively to every deliverable and affected UI surface from Phases 11.1–11.5. Perform actual improvements, not merely an audit, skill installation, or documentation update. Preserve all Phase 11.6 improvements. Complete this checkpoint before proceeding to Phase 11.7.

## 1. Mandatory preflight and permanent skill workflow

Read `AGENTS.md`, `PRODUCT.md`, `DESIGN.md`, `ARCHITECTURE.md`, `skills-lock.json`, `docs/redesign/design-skill-workflow.md`, and the existing Phase 11.1–11.6 reports. Inspect the actual current branch, git status, route tree, installed Next.js documentation and all relevant components. If main has advanced, work from the current legitimate baseline and document its SHA; do not reset to the older commit or overwrite unrelated changes.

Locate and read the installed `SKILL.md` files and relevant references **before editing any UI**. These skill sets were installed in Phase 11.6; verify discovery and pinned versions rather than reinstalling or upgrading them unnecessarily.

| Required skill | Existing source | Required practical application |
|---|---|---|
| Hallmark | `Nutlope/hallmark` | Full app-scope redesign review, composition, hierarchy, token discipline, before/after and kept-wiring checks |
| Astryx | `meta/astryx` | Component anatomy, semantics, accessible states, coherent API and design-system consistency |
| Hairline UI | `hairlineui.com/skills` | Mobile, dark mode, scroll, buttons, UI latency, slow-network and AI-tell fixes |
| 21st | `21st-dev/skill` | Find/check genuinely relevant references for dashboards, navigation, lists and forms; adapt to ExamAhead |
| Unslop | `heydamir/unslop` | Audit and ordered refinement of spacing, color, icons, copy, typography, layout, details, visuals and motion |

Retain Impeccable as the UX/accessibility quality gate (Operate/Read modes). Stageshow remains for product previews/walkthroughs, not real app functionality. Consult all five requested skill sets for **each phase below**, applying relevant guidance and explaining justified non-applicable checks. Do not merely mention their names in a report.

Read the seven installed Hairline repair skills: `fix-mobile`, `fix-dark-leaks`, `fix-scroll`, `fix-buttons`, `fix-ui-lag`, `fix-3g`, `fix-ai-tells`. Check their recorded checksums. If a skill is missing, restore it project-locally from the official source using the existing workflow and pinned version where possible; record actual installation and verification. Do not install Astryx runtime packages or replace Base UI/shadcn. Do not use paid 21st generation, publish to registries or send private code/data to third parties. Respect license/attribution requirements. Preserve the permanent `AGENTS.md` workflow; do not duplicate its bounded block or modify the generated Next.js blocks.

**Precedence:** user requirements, factual data, security and functioning routes first; agreed Modern Academic Workbench / Forest & Brass brand next; complementary skill guidance after that. Do not create five separate visual styles. Existing design system is the starting point; improve it coherently and document any token changes. A materially different brand/palette requires owner approval.

## 2. Phase 11.1 — Re-audit product and UX

Revisit the original findings in `docs/redesign/01-product-ux-audit.md` through `05-redesign-roadmap.md` using current rendered evidence, not stale screenshots.

- Map primary user journeys: job discovery, eligibility, deadlines, updates, calendar, preparation, workspace and account access.
- Capture baseline screens at desktop, tablet and mobile, light/dark, English/Gujarati. Identify the real visual and usability bottlenecks, rank by P0–P3 and distinguish completed fixes from open issues.
- Use Hallmark and Unslop to identify generic patterns, clutter, overly uniform card grids, weak hierarchy, dull surface separation, decorative labels and copy repetition. Use 21st references to compare appropriate alternative compositions; record actual references and what was learned, not a list of copied components.
- Use Astryx to identify inconsistent control anatomy and state vocabulary. Use Hairline UI to identify mobile, theme, scrolling, interaction and loading problems. Use Impeccable to evaluate task completion and accessibility.
- Produce a file-level implementation plan with before screenshots and target compositions. Preserve the historical Phase 11.1 audit; append a new dated reassessment rather than rewriting its old scores as if they were new measurements.
- Audit all route families for consistency, but implement the retrospective scope of Phases 11.2–11.5 below. Do not prematurely redesign the remaining Phase 11.7–11.12 feature interiors.

## 3. Phase 11.2 — Routing, navigation and access UX

Inspect `src/proxy.ts`, `src/config/navigation.ts`, `src/lib/dal.ts`, `src/app/page.tsx`, route group layouts, auth page entry and existing route regression tests.

- Preserve `(public)`, `(auth)`, `(workspace)`, `(admin)` and API route groups, existing URLs, query keys, deep links and redirects. Keep Next.js 16 proxy lightweight; authentication, onboarding and admin authorization remain enforced server-side. Do not treat a session cookie or UI capability as authorization.
- Re-audit navigation labels, ordering, route matching, authority submenu selection, parent/child active state and breadcrumbs. Use one typed source of navigation truth; ensure tablet/mobile menus and command search have the same permitted destinations.
- Make navigation understandable for guest, incomplete onboarding, onboarded and admin states. Ensure Home/Overview is prominent for onboarded users. Guest-only personal actions should communicate the sign-in requirement and preserve a safe return URL.
- Review login/redirect handoffs, focus restoration, keyboard access and back/forward navigation. Do not perform a full login/onboarding visual redesign here; Phase 11.9 owns that scope. Preserve error handling, CSRF, safe callbacks, route authorization and API response semantics.
- Apply Hallmark/21st navigation composition references, Astryx control semantics, Hairline interaction/scroll checks and Unslop label/hierarchy refinement. Do not add new navigation destinations that lack functionality.
- Test unauthorized access, malformed callbacks, role visibility, session expiry, old `auth` versus `authority` links and production `/design-system` gating. Verify no route or security regression.

## 4. Phase 11.3 — Upgrade the shared design system

Inspect `src/config/design-tokens.ts`, `src/app/globals.css`, `src/lib/fonts.ts`, `DESIGN.md`, `src/components/ui/`, `src/components/shared/`, `src/components/layout/primitives.tsx` and the development-only design-system showcase.

### Visual foundations

- Preserve the recognizable Forest & Brass identity while improving visual clarity, contrast and hierarchy. The current warm canvas/sidebar/surfaces can look too similar in captured screenshots; distinguish them through existing semantic tokens, restrained neutrals and precise borders rather than introducing random accent colors. If changing existing token values, provide before/after swatches, contrast results and justification.
- Use Geist Sans for functional UI, Noto Sans Gujarati for Gujarati, Geist Mono/tabular numerals only for useful numeric metadata, and Instrument Serif only in appropriate editorial/brand moments. Set clear type hierarchy and readable line-height. Avoid overuse of tiny mono text, tracked capitals and decorative eyebrow labels.
- Use a consistent spacing scale, control radii, panel radius, icon stroke/sizes, focus treatment, border and shadow rules. Refine surface hierarchy; avoid nested cards, excessive padding, heavy shadows, fake metrics, excessive pills and generic AI visuals.
- Keep one canonical token source or the existing tested CSS/TS synchronization. Add new tokens only when necessary, with both themes and contrast checks. No raw hardcoded component colors or conflicting theme overrides.

### Shared components

Audit and improve actual buttons, icon buttons, inputs, selects, checkboxes, tabs, badges, toolbars, filters, tables, pagination, menus, dialogs, sheets, tooltips, document links, state panels and skeletons. Use Astryx reference anatomy and 21st patterns only where compatible with Base UI/shadcn. Keep native semantics and working APIs.

- Ensure default, hover, focus-visible, pressed, selected, disabled, loading and error states where applicable. Handle repeated clicks and asynchronous feedback without misleading success.
- Distinguish application status, eligibility and data verification. Unknown, zero, unavailable and loading must not look the same. Preserve original source links and verified data rules.
- Mobile input text at least 16px, usable touch areas (44px design target), Gujarati wrap, dark-mode pairing, reduced motion, no transition-all or layout-property animations. No decorative motion that delays work.
- Extend the development-only component preview to show real shared primitives, light/dark, English/Gujarati, long titles and state variants. Keep production access restriction. Run token/contrast regression tests and actual accessibility checks.

## 5. Phase 11.4 — Redesign the application shell

Inspect `src/components/layout/{application-shell,server-application-shell,shell-capabilities-context,app-sidebar,app-header,mobile-navigation,theme-toggle,app-shell}.tsx` and the three route-group layouts. Reuse the canonical shell introduced in Phase 11.4. Do not create another parallel shell or move authorization to the client. Confirm imports before touching legacy components; no unapproved deletion.

- **Desktop:** professional, visually coherent sidebar with compact brand row, sensible group spacing, clear current destination, accessible collapse affordance and quiet account controls. Keep useful destinations readily available. Use a stable main content area, shared alignment and restrained header dividers; avoid excessive toolbar boxes. Refine the existing expanded 240px / collapsed 64px patterns rather than changing dimensions without a reason.
- **Tablet:** verify 768–1023px icon rail behavior, accessible tooltips and alternative labels, command search, overlays and usable main content width. Do not depend on hover for touch devices.
- **Mobile:** compact header and reachable bottom navigation; eliminate logo/search crowding seen in earlier 390px screenshots. Show a coherent More sheet with correct session-specific actions. Check 320px and landscape, safe areas, dynamic viewport height, keyboard-open states, focus trapping/restoration and bottom-navigation overlap. Keep important actions reachable at all scroll positions.
- **Header:** functional global search with appropriate role-scoped destinations, keyboard shortcuts (Mac and Windows), language/theme controls, actual notification state and profile/sign-out actions. Avoid misleading counts, icon-only controls without accessible names and sign-in flicker during session resolution.
- Use Hallmark app-scope composition, 21st navigation references, Astryx controls and overlay semantics, Unslop refinement, and all relevant Hairline repairs. Apply Impeccable critique/adapt/harden. Verify the shell across every route family, without modifying unrelated feature interiors.

## 6. Phase 11.5 — Full main dashboard visual and functional refinement

Inspect `src/app/(workspace)/dashboard/page.tsx`, `src/features/dashboard/types.ts`, `src/lib/dates.ts` and these existing components: `dashboard-view.tsx`, `welcome-banner.tsx`, `upcoming-deadlines-panel.tsx`, `eligibility-overview.tsx`, `recommended-jobs.tsx`, `exam-calendar.tsx`, `latest-updates.tsx`, `applications-overview.tsx`, `preparation-overview.tsx`. Reuse the focused context providers from Phase 10.4.

Design a real aspirant workbench, not a marketing hero or generic admin template. Within the first viewport a candidate should understand their next urgent action, upcoming deadline, and how to find relevant opportunities. Compose a task-first dashboard with a clear primary panel rather than equal-weight cards everywhere.

- Use a compact page header with real IST date, useful actions, and a restrained personalized greeting only when data is available. No fake streaks, generic charts or invented growth metrics.
- Put priority deadlines and relevant recruitments first. Use scan-friendly rows, true date/status, source/verification information and direct detail links. Distinguish due today, future, closed, cancelled and unknown dates. Sort by real deadline, not arbitrary order.
- Present eligibility as a clear actionable breakdown, with exact scope/counts. Do not call a capped subset an all-time total. Unknown mandatory criteria must remain Needs Verification. Do not overstate recommendation quality.
- Make the calendar a useful small month/agenda surface with dynamic IST dates, month/year transitions and clear event actions. Reuse existing date helpers, avoid hardcoded dates, and clearly distinguish confirmed/tentative/unknown events.
- Latest updates should show the real category, relevant source and title without duplicate copy. Applications and preparation sections use actual persisted state, not mock defaults; label available exams separately from tracked exams. Keep all useful links and account actions.
- Responsive composition: use 12-column or equivalent grid at large widths; reflow naturally at tablet; order urgent tasks first on mobile. Preserve reading order and keyboard focus. Avoid tiny charts, clipped cards, unnecessarily tall headings and excessive whitespace. Make actions easy to tap.
- Provide meaningful loading, empty, error, partial-data and success states. Do not silently render empty arrays as successful loads when the backend fails. Use bounded, legitimate database queries; preserve user data isolation and current Phase 11.6 filter contracts.
- Consult actual Hallmark, Astryx, 21st, Unslop and Hairline guidance for the dashboard composition and component choices. Do not copy a reference brand or replace the functional product with Stageshow mockups.

**Critical acceptance condition:** Phase 11.5's public jobs screenshots do not prove the authenticated dashboard looks or works correctly. Capture the actual authenticated dashboard with owner-approved sign-in or a properly isolated test environment using legitimate test sessions. Use clearly labeled synthetic test records only in isolated test environments, never live public data. No production auth bypass, hardcoded owner credentials, exposed session tokens or fabricated dashboard screenshots. If owner OAuth is still unavailable, report the visual verification as pending rather than declaring full completion. Test the component states in isolation in the meantime.

## 7. Verification — all five skill sets, every previous phase

- Follow the actual installed skill versions' workflows and commands. Hallmark: run app-scope before/after `sloplint --render --kept` where supported, fix FAIL and justify REFLEX waivers. Impeccable: context, critique and audit with screenshot review. If context is blocked or Puppeteer render support is unavailable, record the exact error, read references directly, and use available local Playwright screenshots/manual checks; do not claim the skipped tool passed. Use Astryx component/state inspection, actual 21st references, Unslop's ordered passes and all seven Hairline checks. Document which ran and what changed.
- Capture comparable before/after screenshots at 320, 360, 390, 430, 768, 1024, 1280, 1440 and 1920px (plus 640x360 landscape); representative light/dark and English/Gujarati cases. Capture expanded/collapsed shell, More sheet, search, overlays, dashboard loading/empty/error/full states and development design-system states. Inspect screenshots visually, not only overflow metrics. No personal information in committed captures.
- Test keyboard-only navigation, focus visibility, accessible labels, screen-reader semantics, reduced motion, 200% zoom, long Gujarati text, overlay layering, safe areas and scroll behavior. Test throttled CPU/network and report actual measurements; no claimed field performance from a single localhost run.
- Regression-check public jobs/updates, all route groups, pagination, source links, bookmarks and mutations. Preserve Phase 11.6 improvements. Do not regress security or change the meaning of data to improve the appearance.
- Run `bun run arch:check`, `bunx prisma generate`, `bunx next typegen`, `bunx tsc --noEmit`, `bun run lint`, `bun test`, `bun run build` and existing security CI. Add meaningful targeted regression tests. Use an isolated database for integration tests. No bypassing checks or weakening assertions.

## 8. Deliverables and completion gate

Create `docs/redesign/11.6.1-retrospective-design-review.md` and place comparable screenshots in `docs/redesign/screenshots/phase-11.6.1/`. Include:

1. Current baseline SHA, actual installed skill versions/paths and final scope/file inventory.
2. A **5 × 5 evidence matrix** (Phase 11.1–11.5 × Hallmark, Astryx, Hairline UI, 21st, Unslop). Each cell records actual guidance applied, finding, files changed or reviewed, screenshot/test evidence, and blockers or justified non-applicability. Include Impeccable verification separately.
3. Before/after visual review, actual route and accessibility regression results, token changes, control states, unresolved findings and justified waivers. Distinguish audit work (11.1) from implemented fixes (11.2–11.5).
4. Exact tool commands/results, test counts, CI link, final commit SHA, and manual OAuth status. Do not award a self-certified perfect design score.
5. Retain the original phase reports and add the new retrospective result. Update permanent workflow only if necessary, preserving the five mandatory skills for every future UI/UX task.

Commit the scoped verified changes and push to main using the existing project workflow. Verify the final CI run corresponds to that commit. Do not begin Phase 11.7 in this task. If actual authenticated UI remains unverified, explicitly state the outstanding gate; do not present public screenshots as dashboard evidence.

## Strict constraints

- ₹0 monthly infrastructure; no unnecessary dependencies, paid generation or external publishing.
- No new visual framework, competing theme, new landing page or Phase 11.7+ feature redesign.
- No destructive database changes, credential leaks, authorization bypass, route deletions or fake data in production.
- Preserve all valid business logic, Phase 10.4 security/reliability and Phase 11.6 behavior.
- Actual visual improvements and functional evidence are required. Installing skills, tweaking one button or passing a detector alone does not satisfy this phase.
