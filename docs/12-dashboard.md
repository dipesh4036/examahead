# 12 — ExamAhead Dashboard Specification

## Routes & Files
- `src/app/(dashboard)/layout.tsx` — Reusable `DashboardShell` wrapping `DashboardProvider`, `TooltipProvider`, `AppSidebar`, `AppHeader`, and `MobileNavigation`.
- `src/app/(dashboard)/dashboard/page.tsx` — Renders `DashboardContent`.
- `src/config/navigation.ts` — Bilingual (`en` / `gu`) sidebar & mobile navigation config.
- `src/features/dashboard/context/dashboard-context.tsx` — Client state with `localStorage` persistence for locale, sidebar collapse, and bookmarked jobs, plus `⌘K` / `Ctrl+K` keyboard listener.
- `src/features/dashboard/types.ts` & `src/features/dashboard/data/mock-data.ts` — Strongly typed mock Gujarat recruitment, calendar, update, application, and preparation datasets.

## Implemented Interactions
- Collapsible sidebar with expandable submenus and collapsed tooltips.
- Global search command palette (`⌘K` / `Ctrl+K`) filtering mock jobs and updates.
- Live English / ગુજરાતી switching across shell and all dashboard sections.
- Light / Dark theme switching via `next-themes`.
- Interactive monthly calendar (`Dec 2026` / `Jan 2027`) with selected-date event details and Confirmed/Tentative distinction.
- Department (`All`, `GPSC`, `GSSSB`, `GPSSB`, `Other`), Eligibility (`Eligible`, `Needs Verification`, `Not Eligible`), and Saved-only filtering on Recommended Jobs.
- Persistent bookmarks and recruitment detail dialog.
- Tabbed Latest Updates (`All Updates`, `Admit Cards`, `Results`, `Answer Keys`, `Corrigendum`).
- Notification dropdown with unread count and mark-all-read action.

## Scope Notes
All data is mock/demo data for Phase 03 UI engineering; no authentication, database, scraping, or landing page is included.
