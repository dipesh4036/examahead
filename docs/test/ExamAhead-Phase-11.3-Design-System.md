# ExamAhead — Phase 11.3: Professional Design System

**Repository:** `dipesh4036/examahead`  
**Baseline commit:** `2fc7b2a256f366f458cc4bedc7ea42353c688f56`  
**Scope:** Design foundations and reusable UI primitives. Do not redesign entire feature pages or build the landing page in this phase.

## 1. Objective

Create a coherent, professional, accessible dashboard design system for Gujarat government examination aspirants. The system must serve dense recruitment data, deadlines, preparation, and personal workspace tasks equally well on mobile, tablet and desktop. Preserve product truth, existing routes, authorization, business logic, brand assets and English/Gujarati support.

## 2. Required design skills and preflight

Use the installed pinned skills from `skills-lock.json`; do not update them during this phase without approval.

- **Impeccable (4.13.1):** Primary UX authority. Run its context launcher once; read the relevant `new-work`, `new-work-world`, `operate`, `extract`, `colorize`, `typeset`, `adapt`, and `craft-floor` references as applicable. Use Operate mode. If the launcher fails, report it and read the project context directly; do not pretend the tool ran.
- **Hallmark (2.0.0):** Visual craft and consistency. Follow the preflight, redesign, app-scope flow, gates, controls, and states references. Read the locked project design system first. Use `sloplint --scope app --render` against the running local application; follow the installed command syntax. Fix applicable Floor failures and document genuine exceptions. No marketing hero rules for dashboards.
- **Stageshow (1.1.1):** Reserved for Phase 11.12. Do not import its mock UI kit or demo animations into functional dashboard components.

Read `AGENTS.md`, `PRODUCT.md`, `DESIGN.md`, `ARCHITECTURE.md`, `skills-lock.json`, `package.json`, `src/app/globals.css`, `src/config/design-tokens.ts`, `src/lib/fonts.ts`, `src/components/ui/`, `src/components/shared/`, `src/components/layout/`, and `src/app/design-system/page.tsx`. Review `docs/redesign/01-product-ux-audit.md` through `07-access-control-matrix.md`. Inspect actual imports and component APIs before editing. Capture before screenshots of the design system and representative real routes. Record the planned files and design decisions before implementation.

## 3. Visual direction — Modern Academic Workbench

Adopt Direction 1 from `docs/redesign/04-visual-directions.md` as the baseline. Refine Forest & Brass rather than replacing the brand with a generic SaaS theme. Aim for a quiet academic workbench: clear tables, predictable controls, restrained accents, subtle dividers, and precise typography.

### 3.1 Color foundations

Use the following palette as the starting point. Adjust individual contrast-sensitive tokens only after measuring contrast, and document every adjustment. Do not introduce a second competing accent.

| Semantic role | Light | Dark |
|---|---|---|
| Canvas | `#F7F5EE` | `#0F1612` |
| Surface / popover | `#FCFBF7` | `#16201B` |
| Sidebar / secondary surface | `#EFECE2` | `#121B16` |
| Main text | `#1B2620` | `#ECEAE0` |
| Secondary text | `#4A5850` | `#A3B0A6` |
| Primary | `#233B2E` | `#C8B07A` |
| Primary foreground | `#FCFBF7` | `#151E19` |
| Brass accent (sparingly) | `#B59B62` | `#B59B62` |
| Accessible brass text | `#6D5829` | `#D7C394` |
| Subtle divider | `#D8DDD1` | `#27362E` |
| Success surface / text | `#E7F2EB` / `#1D5435` | `#173123` / `#8CE0AE` |
| Warning surface / text | `#FBF4DF` / `#785212` | `#332914` / `#F2C97D` |
| Danger surface / text | `#FCEBEC` / `#991B1B` | `#391B1E` / `#F5A3A3` |

Define separate semantic tokens for accessible control boundaries, focus rings, link text, info, selected, hover, active, disabled, skeleton, overlay, primary-hover, charts and inverse surfaces. Subtle divider colors need not serve as interactive control boundaries. Validate WCAG 2.2 AA: normal text 4.5:1, large text 3:1, meaningful non-text UI contrast 3:1 where applicable. Do not use color alone to communicate state. Support light, dark and system theme without hydration flash. No gradients, neon colors, ornamental badges or arbitrary hardcoded feature-level colors.

### 3.2 Single source of truth

Update `src/config/design-tokens.ts` and `src/app/globals.css` coherently. Prefer runtime CSS custom properties as the styling source, with typed metadata or generated synchronization where needed. Avoid manually maintaining divergent hex tables. Map tokens into existing Tailwind v4/shadcn semantic variables; retain compatible aliases for existing components. Add a consistency check or test to catch drift. Do not introduce another CSS framework or parallel design system.

### 3.3 Typography

Use Geist Sans for headings, controls, labels and dashboard content. Reserve Instrument Serif for limited brand/editorial moments outside dense UI. Use Noto Sans Gujarati with adequate line height (approximately 1.7), no clipped conjuncts and no artificial letter spacing. Use Geist Mono or tabular numerals for advertisement numbers and appropriate numeric data only.

Suggested fixed rem scale (at default 16px root): page title 28px/1.25; section title 20px/1.4; group heading 16px/1.5; body 14–16px/1.5; metadata 12–13px/1.5. Use modest weight differences. Do not use tracked-uppercase table headings, eyebrow labels, giant dashboard greetings or fluid display typography. Ensure browser zoom and text resizing remain usable.

### 3.4 Geometry and density

- Four-pixel spacing system: 4, 8, 12, 16, 20, 24, 32, 40, 48, 64.
- Controls: compact desktop 32–36px visuals with appropriate target areas, default 40px, touch 44px minimum preferred. Preserve WCAG minimum target requirements and spacing exceptions where legitimate.
- Radius: 4px small, 6px controls, 8–10px panels, 12px overlays; pill only for genuinely pill-shaped status or selection controls.
- One border system; shadows only where hierarchy requires floating surfaces.
- Mobile gutters 16px (12px on very narrow screens if needed), tablet 24px, desktop 24–32px. Preserve a capped readable content width; allow designated data tables a wider controlled region.
- Tables before repetitive cards for dense desktop data. On mobile, use deliberate list or stacked-row patterns rather than shrinking desktop tables. Avoid nested cards.
- No global overflow hiding to conceal defects. Use `overflow-x: clip` only as required by Hallmark and separately verify actual overflowing descendants, legitimate local scroll regions, focus and overlays.

### 3.5 Iconography and motion

Use the existing Lucide library, consistent optical sizes (16/18/20/24px) and stroke weights. Accessible labels for icon-only buttons; tooltips do not replace accessible names. No emojis as navigation icons. Keep transitions around 150–200ms, limited to purposeful properties (opacity/transform for motion). Never `transition: all`; no layout-property animation or page-load choreography. Honor reduced motion and preserve keyboard focus.

## 4. Component system

Inventory and reuse existing shadcn/Base UI components before adding anything. Preserve existing public props, accessibility semantics, handlers, test IDs and form contracts; do not create duplicate primitive libraries.

Audit and normalize these patterns:

| Group | Components / patterns |
|---|---|
| Actions | Primary, secondary, outline, ghost, destructive, icon button, button group, link |
| Inputs | Text, textarea, search, select, combobox (if present), checkbox, radio, switch, date field, field labels, validation |
| Navigation | Tabs, breadcrumbs, sidebar item, dropdown menu, pagination, mobile navigation pattern |
| Data display | Data table, header, sortable column, row actions, compact list, metadata, badges, separators, stat blocks |
| Feedback | Alert, toast, field error, skeleton, empty state, error state, success state, pending action |
| Overlays | Dialog, sheet/drawer, popover, tooltip; use existing accessible primitives and portals |
| Layout | Page container, page header, section header, toolbar, responsive grid, panel, sticky action area |

For interactive components demonstrate default, hover, focus-visible, active/pressed, disabled, loading, selected and error states where applicable. Do not add fake states that do not make semantic sense. Preserve keyboard support, focus trapping/return, form labels, and readable screen-reader output. For data surfaces show loading, empty, error and populated states, including long Gujarati text and missing data.

## 5. ExamAhead-specific semantic patterns

Define a shared presentation vocabulary for recruitment availability, eligibility, verification, deadlines, official notices and application stages. Keep status dimensions distinct: an Open application is not necessarily Verified or Eligible. Unknown/unannounced/needs-review states must remain honest, with neutral visual treatment and explicit labels. Do not infer missing salary, vacancy, dates or qualification. Never communicate a government affiliation through symbols or colors.

Create shared style patterns for:
- Compact recruitment metadata and official document links with adequate hit areas.
- Eligibility and verification messages, including uncertainty.
- Deadline date/time display and a calendar legend using existing date utilities.
- Data table row actions and long Gujarati titles.
- Neutral empty states with meaningful next actions, not decorative illustrations or invented metrics.

Do not modify classification, eligibility, ingestion or data persistence logic in this phase.

## 6. Development-only design system showcase

Improve the existing `/design-system` page into a useful component workbench. Keep its production access guard in `src/proxy.ts` intact. Include palette and contrast pairs, typography samples in English/Gujarati, spacing/radius examples, icons, component variants and states, table/list samples, accessible forms, skeletons and responsive examples. Use explicitly labeled demonstration fixtures only; never treat them as live recruitment data. Show theme and density variations with existing controls where appropriate. Keep this route excluded from ordinary user navigation.

## 7. Implementation boundaries and file plan

Expected primary files: `DESIGN.md`, `src/config/design-tokens.ts`, `src/app/globals.css`, `src/lib/fonts.ts` (only if needed), `src/components/ui/*`, `src/components/shared/*`, shared layout primitives, `src/app/design-system/page.tsx`, and focused design-system tests. Inspect actual names and document any additional file before editing. Shared primitive updates may propagate visual improvements to existing screens, but do not rebuild page compositions, rename routes or remove components without approval. Full shell redesign is Phase 11.4; dashboard is 11.5; jobs/updates is 11.6.

**Known Phase 11.2 regression to carry forward:** `/jobs` queries 50 rows server-side and applies 12-row client-side slicing in `job-discovery-view.tsx`. Log this as an open defect with a reproduction using more than 50 records; Phase 11.6 must replace it with one pagination contract (matching query page size, total, filter/sort semantics and URL state). Do not claim it fixed by changing labels or tokens. Also retain the pending live OAuth verification gate.

## 8. Verification gates

- Capture before/after screenshots of design-system and representative public pages at 320, 360, 390, 430, 768, 1024, 1280, 1440 and 1920 CSS pixels; exercise English/Gujarati and light/dark modes. Use a manageable documented matrix and visually inspect each breakpoint and component family.
- Check keyboard-only navigation, focus visibility, dialog focus return, touch targets, 200% zoom/text scaling, 320px reflow, long content, contrast, theme switch and reduced motion. No unintended horizontal overflow, clipped controls or unreadable content.
- Run the installed Impeccable audit/detector and Hallmark app-scope sweep. Save actual commands and results. If tooling fails, report the limitation, not a fabricated pass.
- Run `bun run arch:check`, `bunx prisma generate`, `bunx next typegen`, `bunx tsc --noEmit`, `bun run lint`, `bun test`, `bun run build`, and existing security checks. Preserve all Phase 10.4/11.2 tests and protections. Do not weaken tests to make the redesign pass.
- Test existing public paths, `/design-system` development access and production restriction. Do not claim live authenticated verification without an actual authenticated session. Never introduce an auth bypass for screenshots.

## 9. Deliverables

Update `DESIGN.md` to lock the revised design system, including rationale, palette, semantic tokens, typography, spacing, responsive rules, component states and anti-patterns. Create `docs/redesign/08-design-system.md` with file-level changes, before/after comparisons, measured contrast, component inventory, skill audit results, accessibility findings, responsive evidence and unresolved issues. Store non-sensitive screenshot evidence under `docs/redesign/screenshots/phase-11.3/` or document an accessible local path; do not commit excessive binary artifacts. Report any limitations candidly.

Commit and push verified changes to main, provide commit SHA and completed GitHub Actions URL. Do not claim a perfect UX score or completed audits without evidence.

## Constraints

- Monthly infrastructure budget remains ₹0.
- No landing page, Stageshow walkthrough or unrelated features.
- No database migration, production data changes or authentication/security weakening.
- Preserve routing, APIs, business logic, official source links, legal copy and bilingual functionality.
- No new dependencies unless essential and explicitly justified.
- No fabricated product metrics, fake production data or audit results.
- Use a consistent design system, not one-off page styles.

**Next phase after independent review:** Phase 11.4 — Application Shell (sidebar, header, breadcrumbs, navigation, responsive structure).
