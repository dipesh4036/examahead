# Phase 12.2.1 — 21st.dev Component Inventory (Provisional / Auth-Blocked)

**Status:** **BLOCKED on 21st.dev authentication** (`Not signed in. Run 21st login or set TWENTYFIRST_TOKEN.`).  
Unauthenticated requests to `npx -y @21st-dev/cli find` fail with `Not signed in`, and `https://21st.dev/r/<author>/<slug>` returns `{"error":"Authentication required","reason":"authentication_required"}`. Public web search (`site:21st.dev`) confirms catalog categories exist, but actual TSX source code, exact licenses, dependencies, and Base UI compatibility **cannot be verified** without `TWENTYFIRST_TOKEN` / `21st login`.

Per Phase 12.2.1 rules, **no slugs are fabricated** and **no runtime components are installed**. Below is the provisional 16-slot matrix awaiting `21st login` / `TWENTYFIRST_TOKEN` before final scoring (Student Usability 25, Visual Fit/No-Slop 20, Accessibility 20, Stack Compatibility 15, Mobile/Gujarati 15, Dependency Footprint 5) and owner approval.

---

## Provisional 16-Slot Inventory

| # | Slot | Search Terms | Target Phase | Current Local Primitive / Fallback | Status & Owner Decision Needed |
|---|---|---|---|---|---|
| 1 | **Design system / compact button** | `minimal button`, `accessible button` | 12.2.2 | `src/components/ui/button.tsx` (`@base-ui/react` + CVA) | **BLOCKED (Auth)** — inspect 21st.dev candidates after `21st login`, or retain Base UI `Button` |
| 2 | **Sidebar** | `minimal sidebar`, `dashboard navigation` | 12.2.3 | `src/components/layout/app-sidebar.tsx` | **BLOCKED (Auth)** — Chronicle-style quiet rail reference; inspect 21st.dev after auth |
| 3 | **Header** | `compact app header`, `navigation bar` | 12.2.3 | `src/components/layout/app-header.tsx` | **BLOCKED (Auth)** — compact search + notifications + account |
| 4 | **Mobile navigation** | `bottom navigation`, `mobile tab bar` | 12.2.3 | `src/components/layout/mobile-navigation.tsx` | **BLOCKED (Auth)** — 5-destination bar (`Home, Jobs, Calendar, Study, More`) |
| 5 | **Search** | `command palette`, `compact search input` | 12.2.3 / 12.2.5 | `src/components/ui/input.tsx` + `dialog.tsx` | **BLOCKED (Auth)** — public web search noted `kokonutd/action-search-bar` (`/@kokonutd/components/action-search-bar`), code/license gated on auth |
| 6 | **Account menu** | `accessible dropdown menu` | 12.2.3 | `src/components/ui/popover.tsx` | **BLOCKED (Auth)** — keyboard-accessible account & locale/theme menu |
| 7 | **Recruitment feed** | `compact list`, `job listing`, `list item` | 12.2.4 | `src/features/dashboard/components/recommended-jobs.tsx` | **BLOCKED (Auth)** — text-first list row with publication date + deadline |
| 8 | **Status indicator** | `minimal status badge`, `dot label` | 12.2.4 | `src/components/shared/status-badges.tsx` + `badge.tsx` | **BLOCKED (Auth)** — quiet status chips (no decorative pulsing dots) |
| 9 | **Deadline list** | `agenda list`, `deadline list` | 12.2.4 | `src/features/dashboard/components/upcoming-deadlines-panel.tsx` | **BLOCKED (Auth)** — IST remaining-days rows |
| 10 | **Exam update row** | `activity list`, `notification list` | 12.2.4 | `src/features/dashboard/components/latest-updates.tsx` | **BLOCKED (Auth)** — compact date-labelled update rows |
| 11 | **Empty / loading / error** | `empty state`, `skeleton` | 12.2.4 | `src/components/shared/state-panels.tsx` + `skeleton.tsx` | **BLOCKED (Auth)** — localized EN/GU empty/error/loading states |
| 12 | **Filter drawer** | `mobile filter sheet`, `accessible dialog` | 12.2.5 | `src/components/ui/sheet.tsx` + `dialog.tsx` | **BLOCKED (Auth)** — `/jobs` advanced filter drawer |
| 13 | **Calendar** | `compact calendar`, `agenda`, `event calendar` | 12.2.5 | `src/features/dashboard/components/exam-calendar.tsx` | **BLOCKED (Auth)** — mobile agenda + desktop month/agenda |
| 14 | **Materials list** | `file list`, `document list` | 12.2.7 | `src/components/shared/document-link.tsx` | **BLOCKED (Auth)** — official syllabus/papers + community materials |
| 15 | **Upload form** | `file upload`, `dropzone`, `accessible form` | 12.2.7 | New slot (post-preflight approval) | **BLOCKED (Auth)** — gated on both `21st login` and Phase 12.2.1 storage preflight decision |
| 16 | **Report / moderation** | `confirmation dialog`, `select`, `form feedback` | 12.2.7 / 12.2.8 | `src/components/ui/dialog.tsx` + `select.tsx` | **BLOCKED (Auth)** — takedown/report dialog & admin moderation |
