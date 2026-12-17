# Phase 12.2.3 — Shell Specification & Plan

## 1. Navigation & Role Matrix

- **Desktop Primary (`getDesktopPrimaryNavItems`):**
  - Onboarded: `Home` (`/dashboard`), `Jobs` (`/jobs`), `Updates` (`/updates`), `Calendar` (`/exams/calendar`), `Study` (`/preparation`).
  - Guest / Incomplete onboarding: `Jobs`, `Updates`, `Calendar`, `Study` (no protected `/dashboard`).
- **Secondary `My activity` / `મારી પ્રવૃત્તિ`:** `My Applications` (`/me/applications`), `Saved` (`/me/saved`), `Documents` (`/me/documents`).
- **Explore / વધુ:** `Exams` (`/exams`), `Syllabus` (`/preparation/syllabus`), `Previous Papers` (`/preparation/papers`).
- **Account / Header / More:** `Notifications` (`/me/notifications`), `Profile` (`/me/profile`), `Settings` (`/settings`), `Data Health` (`/admin/data-health`, admin-only).
- **Mobile Bottom Bar (`getMobilePrimaryNavItems`):**
  - Onboarded: `Home`, `Jobs`, `Calendar`, `Study`, `More`.
  - Guest / Incomplete onboarding: `Jobs`, `Updates`, `Calendar`, `Study`, `More`.

## 2. ReUI & Primitive Provenance

- Retained existing accessible `@base-ui/react` primitives (`Button`, `Dialog`, `Sheet`, `Popover`, `Tooltip`, `Input`, `Badge`) styled with Deep Teal tokens (`bg-sidebar`, `bg-selected`, `text-selected-foreground`, `border-sidebar-border`).
- No new heavy external dependencies added; `@reui` registry remains configured for Phases 12.2.4–12.2.8.
