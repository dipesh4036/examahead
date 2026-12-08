# 08 — Application Wireframes & Layout Architecture

## Shell Structure
- **Desktop (`>= 768px`):**
  - Left `AppSidebar`: `240px` expanded, `64px` collapsed (`examahead:sidebar-collapsed` persisted locally). Contains primary navigation (`Overview`, `Discover Jobs` with board submenus, `Latest Updates`, `Exams` with Calendar/Syllabus submenus), workspace links (`Preparation`, `My Applications`, `Saved Jobs`, `Notifications`), support links (`Settings`, `Help & Feedback`), and user profile footer.
  - Top `AppHeader`: `64px` sticky bar with Breadcrumb navigation, Global Search (`⌘K` / `Ctrl+K` Command Palette), English / ગુજરાતી toggle, Light / Dark theme toggle, Notifications popover, and Profile popover.
  - Main canvas: `1280px` max width (`PageContainer`), `16px` / `20px` / `24px` responsive padding, `24px` section gap.
- **Mobile (`< 768px`):**
  - `64px` compact top header with ExamAhead logo, search trigger, language toggle, and notifications/profile controls.
  - Fixed bottom navigation bar (`Home`, `Jobs`, `Updates`, `Exams`, `More` drawer) with `env(safe-area-inset-bottom)` and `pb-24` clearance on `<main>`.

## Dashboard Composition (`/dashboard`)
1. **Welcome Banner:** Compact greeting, IST date, contextual summary, subtle stepwell linework, profile shortcut.
2. **Row 1 (7 / 5 cols):** Forest-green `UpcomingDeadlinesPanel` with brass accents + `EligibilityOverview` (3 states linking to filtered jobs).
3. **Row 2 (7 / 5 cols):** `RecommendedJobs` (department filters, saved filter, bookmarking, detail modal) + interactive `ExamCalendar` (month switcher, confirmed vs. tentative badges).
4. **Row 3 (7 / 5 cols):** `LatestUpdates` (5 category tabs) + stacked `ApplicationsOverview` & `PreparationOverview`.
