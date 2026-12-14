# ExamAhead — Phase 11.4: Premium Responsive Application Shell

Repository: `dipesh4036/examahead`

Baseline commit: `ccbfe3c7993fd20435e6e96effede22815bb8a0c`

## Objective

Redesign the entire shared application shell into a polished, professional, task-oriented SaaS workbench. This phase concerns the global navigation and layout only, not a redesign of every feature page. Preserve the existing routing, backend, security, data contracts and all functional interactions.

## 1. Design skill workflow

- Read `PRODUCT.md`, `DESIGN.md`, `AGENTS.md`, `skills-lock.json`, and `docs/redesign/01-product-ux-audit.md` through `08-design-system.md`.
- Use the installed Impeccable version in Operate mode: run context, read the shape, operate, layout, adapt, harden, critique, and craft-floor references as applicable. If the launcher fails, document it and follow its manual context fallback.
- Use Hallmark full redesign in app scope: read redesign, flow/app screens, craft, interaction-and-states and gates. Record before screenshots, wiring inventory, Picks block and file-level plan. Keep every route, handler, accessibility hook and existing functional destination.
- Stageshow is reserved for a later showcase phase; do not build fake UI or animate the real dashboard like a marketing page.
- Do not upgrade the skills or enable telemetry without owner approval. Run only installed tooling or explicitly permitted free tools.

## 2. Baseline findings from actual GitHub screenshots and code

Inspect these committed screenshots first:
- `docs/redesign/screenshots/phase-11.3/jobs-1440-after.png`
- `docs/redesign/screenshots/phase-11.3/jobs-390-after.png`
- `docs/redesign/screenshots/phase-11.3/updates-1440-after.png`

The existing shell feels flat and dated: the sidebar is heavily cream-tinted, navigation hierarchy is weak, the desktop toolbar is a row of outlined buttons, and mobile chrome competes for scarce space. The brand is recognizable but the surface treatment lacks premium product precision. The jobs content itself has unresolved density and pagination issues; defer those to Phase 11.6.

Code findings to verify and address:
- `DashboardShell` lives inside `src/features/dashboard/components/dashboard-view.tsx`, while `src/components/layout/app-shell.tsx` is another shell implementation. Inspect references before consolidation.
- Sidebar and mobile navigation use `getVisibleNavItems({ authenticated: Boolean(session?.user) })` without `isAdmin`; authenticated users with incomplete onboarding are not distinguished. Use trusted server-derived role/onboarding capabilities; do not infer authorization from local state.
- Header quick links contain `/me/applications` even for guests. Filter every command/search destination by access policy.
- Header imports `NOTIFICATION_CATEGORY_META` from `mock-workspace`; separate genuinely static taxonomy into a neutral config if needed, not mock production records.
- Sidebar submenus use local and legacy department-filter state alongside URL parameters. Make URL state the authoritative navigation selection.
- Breakpoint behavior is inconsistent: the sidebar becomes visible at `md`, its Suspense fallback at `lg`, and mobile bottom navigation disappears at `md`. Align the shell's responsive rules and fallback geometry.
- The mobile More sheet uses a personal workspace heading even for guests. Make it session-aware.
- Header/breadcrumb, navigation labels and keyboard shortcuts need consistent EN/GU localization.

Do not claim these are exhaustive; inspect all current imports and actual rendering first.

## 3. Visual direction — Modern Academic Workbench, refined

Preserve ExamAhead brand mark, forest primary, and subtle brass accents. Do not introduce a second design system. The user wants a noticeably better professional shell, not a minor reskin.

Use the existing Phase 11.3 semantic tokens as the starting contract. Explore a cleaner, lighter neutral canvas/sidebar, stronger surface distinction, quieter borders and more precise selected states. If changing the locked palette, first show two or three labeled shell comps in the audit, choose the best with a rationale, and synchronize `DESIGN.md`, `globals.css`, `design-tokens.ts`, preview and contrast tests in one change. Preserve dark mode and brand assets. Do not make every panel beige or every action green. Use brass only where it communicates brand or state; no decorative gradients, glow, glass panels, icon tiles, gratuitous shadows, or uppercase tracked labels.

Typography: Geist Sans UI, Noto Sans Gujarati where appropriate, Geist Mono for actual tabular values. Use a tight fixed scale, consistent icon geometry and existing 4px spacing scale. Prefer 14px readable nav labels, 16–18px icons, 6–8px control radius and quiet surface separation. Do not add ornamental imagery or giant page headings.

## 4. One canonical application shell

Inspect these actual files and their callers:
- `src/features/dashboard/components/dashboard-view.tsx`
- `src/components/layout/app-shell.tsx`
- `src/components/layout/app-sidebar.tsx`
- `src/components/layout/app-header.tsx`
- `src/components/layout/mobile-navigation.tsx`
- `src/components/layout/primitives.tsx`
- `src/components/layout/theme-toggle.tsx`
- `src/config/navigation.ts`
- `src/features/dashboard/context/` providers
- `src/app/(public)/layout.tsx`, `(workspace)/layout.tsx`, `(admin)/layout.tsx`
- `src/lib/dal.ts`, `src/auth.ts`, `src/proxy.ts`

Extract a single shared shell component into the appropriate layout module. Keep dashboard content separate from layout chrome. Preserve the provider composition and avoid remounting/resetting workspace state unnecessarily; test navigation between route groups. Verify references to the legacy AppShell including design-system preview before removing or migrating it. Do not delete components or change URLs without an explicit migration plan. Prefer reuse of existing Base UI/shadcn primitives over new libraries.

Use one main landmark, skip-to-content link, header, accessible navigation, sidebar and mobile navigation. Establish consistent layout dimensions as tokens. Define content gutters, max widths, safe-area padding and z-index layers. Ensure page scroll, sticky header/sidebar, long menus, tables and popovers work together without clipping or double scrollbars. Do not use overflow clipping to hide layout defects.

## 5. Desktop sidebar

- Expanded approximately 240–256px; collapsed rail 64–72px, depending on the measured composition. No width animation. Persist the non-sensitive collapse preference without hydration flashes.
- Strong brand/header alignment. Group by Discover, Prepare, My Workspace, Account, Admin using the existing config; for onboarded users, put Overview in a readily discoverable location, without duplicating links.
- Each row has a consistent icon, label and hit area. Current route uses a clear restrained selection, not multiple competing badges. Submenus only when useful; Jobs board links may collapse automatically outside that section. Keep parent and child selection unambiguous, including `authority` query state.
- Collapsed rail has accessible icon labels, tooltips and reliable submenu access. No hidden inaccessible destinations.
- Sidebar content scrolls independently when tall; footer/account menu stays reachable. No invented account labels or fake counters. Guests receive appropriate sign-in affordance.
- Verify admin destinations appear for authorized admins and never for ordinary users; route authorization remains independent.

## 6. Header and global search

- Design a restrained sticky toolbar approximately 56–64px high. Breadcrumb/current location left; search and useful actions right. Use ghost/icon controls where appropriate instead of an uninterrupted row of outlines.
- Breadcrumbs reflect real routes and detail context, with correct accessible current-page semantics. Do not duplicate the same heading or add decorative crumbs. Handle long Gujarati strings gracefully.
- Keep global search functional: keyboard shortcut (Cmd/Ctrl+K), search input, appropriate route suggestions, result navigation, Escape, focus restoration, and actual jobs search using URL query. If only shortcut navigation is supported, call it navigation/search honestly rather than claiming full-text search across the entire database.
- Language and theme controls must be understandable, localized and keyboard accessible. Show explicit Sign in for guests, and notification/account actions only for appropriate authenticated states.
- Profile menu: verified user identity, Profile, Settings, Sign out. Never expose development/demo reset actions to production users. Notification count reflects actual state; do not expose personal data to guests or after account switching.
- Handle session loading without flashing signed-in or signed-out controls incorrectly. Preserve safe callback URLs, including current path and valid query where appropriate.

## 7. Responsive shell behavior

Use a single shared breakpoint contract. Suggested layout (adjust based on measured behavior):

| Width | Shell |
|---|---|
| 320–767px | Compact header, mobile bottom navigation and More sheet |
| 768–1023px | Compact rail or navigation drawer; no cramped expanded sidebar |
| 1024–1279px | Collapsible desktop sidebar, compact header |
| 1280–1920px+ | Expanded/collapsed sidebar by user preference, consistent bounded content |

Mobile:
- Show only essential toolbar actions; move secondary settings into More or a suitable menu without making them inaccessible.
- Preserve branded identity, easy search and visible sign-in; fit at 320px without horizontal clipping. Do not squeeze translated labels into unreadable type.
- Bottom navigation maximum five items: guests use Jobs, Updates, Exams, Calendar, More; for onboarded users make Overview easily available (choose a documented priority order and expose all remaining destinations in More). Admin navigation must be accessible when authorized.
- Clear active state on nested routes; More is active when a contained destination is active. Include aria-current where appropriate.
- Minimum 44px touch targets, safe-area inset, sufficient main padding, no overlap with fixed CTAs, browser bottom bar, virtual keyboard, or sheet. Close menu on navigation; restore focus correctly.
- Support short landscape viewports, zoom to 200%, reduced motion, long labels, large text and keyboard use. No hover-only functionality.

## 8. Route/security invariants

Preserve Next.js 16 route groups and all public URLs. Keep `src/proxy.ts` lightweight and DAL/API checks authoritative. A client role/capability is for presentation only. No authorization checks based on cookie presence or localStorage. Use the existing trusted server-side session and admin checks; extend read-only UI capability derivation if required. Keep guests, incomplete-onboarding users, onboarded users, expired sessions, and admins distinct. No public raw-data API additions, no changes to database or ingestion. Do not cache private data across users. Do not introduce an auth bypass for screenshots/tests.

## 9. Verification

Before/after screenshot comparisons for actual rendered shell on Jobs, Updates, Exams and Preparation; and authenticated Overview, workspace and admin where verified sessions are available. Use safe test accounts in an isolated database or explicitly labeled component fixtures for visual-only states. Never misrepresent a fixture as a successful Google OAuth flow.

- Test widths 320, 360, 390, 430, 768, 1024, 1280, 1440 and 1920; both themes and EN/GU. Include short landscape viewport and 200% zoom.
- Verify all links, submenus, active states, URL filter selection, keyboard navigation, tooltip access, search, focus trap/return, theme/locale persistence, sign-out, account switching, and admin visibility. Test route-group navigation and back/forward.
- Test no unauthorized links in guest search and no sensitive workspace state after logout. Retain existing server guards.
- Run Hallmark sloplint in app scope against actual running routes, before and kept comparison where supported. Run Impeccable critique, adapt, audit and detector using installed instructions. Inspect screenshots yourself; automated detector output alone is not visual approval. Document unavailable commands and waivers.
- Add meaningful shell/nav regression tests. Run `bun run arch:check`, `bunx prisma generate`, `bunx next typegen`, `bunx tsc --noEmit`, `bun run lint`, `bun test`, `bun run build`, production Playwright and actual GitHub Actions CI.
- Zero new console errors, horizontal overflow, broken navigation or accessibility regressions. Report checks actually performed, not blanket claims of compliance.

## 10. Deliverables and scope boundary

Create `docs/redesign/09-application-shell.md` with file-level changes, design decisions, breakpoint rules, navigation/access matrix, before/after comparison, regression evidence, Hallmark/Impeccable results and remaining limitations.

Commit representative privacy-safe screenshots under `docs/redesign/screenshots/phase-11.4/` (desktop expanded/collapsed, tablet, 320/390 mobile, More sheet, dark mode, Gujarati; distinguish guest, fixture and authenticated states). Do not commit personal data or credentials. Commit and push verified changes to main; provide commit SHA and CI URL.

Carry forward to Phase 11.6: double pagination (server 50 vs client 12), OPT–OUT Unicode notice exclusion, repetitive missing metadata, job/filter density and duplicate update text. Do not hide these issues or expand this phase into a full feature redesign. Phase 11.5 is the actual dashboard content redesign.

Constraints: ₹0 monthly infrastructure budget, no paid services, no landing page, no fake data, no destructive database edits, no unrelated refactors, no weakened security, no fabricated test evidence. Maintain the design system and every existing feature.
