# 19 — Personal Workspace (`/me/applications`, `/me/saved`, `/me/notifications`, `/me/documents`)

## Routes & Purpose
- `/me/applications` (`ApplicationsView`) — Personal recruitment tracker with Table and Kanban views, 11 manual stages (`Interested` through `Withdrawn`), personal notes, application history dialog, and confirmation before removal. Official recruitment status is fetched from `MOCK_RECRUITMENTS` and displayed separately from manual personal status.
- `/me/saved` (`SavedResourcesView`) — Centralized bookmark library across `Jobs`, `Exams`, `Updates`, `Syllabus`, and `Previous Papers`, synchronized with `DashboardContext`.
- `/me/notifications` (`NotificationsView`) — 9 notification categories, read/unread state, mark all as read, and notification preferences synchronized with the header notification bell. Demo-only; no email/push delivery.
- `/me/documents` (`DocumentsChecklistView`) — P1 preview for tracking Educational, Category, EWS, Non-Creamy Layer, and recruitment-specific certificates with manual expiry dates. No file uploads and no assumed universal validity periods.

## Persistence & Privacy
- Stored locally under versioned `localStorage` keys (`examahead:applications:v1`, `examahead:notifications:v1`, `examahead:documents:v1`, etc.) via `DashboardContext`.
- Demo profiles and mock records only; no sensitive personal identifiers (Aadhaar, PAN, certificate scans) are collected.
