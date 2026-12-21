# Phase 13.3 — Navigation Contract (`src/config/navigation.ts`)

## Shared Configuration
Single source of truth `getNavigationItems(capabilities)` shared across `DesktopSidebar`, `MobileNavigation`, and `MobileDrawer`.

- **Primary:** `Home` (`/` for guests, `/dashboard` for onboarded users), `Jobs` (`/jobs`), `Updates` (`/updates`), `Calendar` (`/exams/calendar`), `Study` (`/preparation`).
- **Explore (Preserved Public Routes):** `Exams` (`/exams`), `Syllabus` (`/preparation/syllabus`), `Previous Papers` (`/preparation/papers`), and `Study Materials` (`/preparation/materials`, gated by `MATERIALS_ENABLED === "true"` + onboarded auth).
- **MY WORKSPACE (Onboarded Users Only):** `Saved Jobs` (`/me/saved`), `Applications` (`/me/applications`), `Documents` (`/me/documents`), `Notifications` (`/me/notifications`), `Profile` (`/me/profile`), `Settings` (`/settings`).
- **ADMIN (Admins Only):** `Data Health` (`/admin/data-health`), and `Materials Moderation` (`/admin/materials` when `MATERIALS_ENABLED === "true"`).

## Security & Route Protection
- `ServerApplicationShell` derives capabilities strictly via `getShellCapabilities()` in `src/lib/dal.ts`.
- `requireOnboardedUser` and `requireAdminUser` remain enforced on protected routes.
