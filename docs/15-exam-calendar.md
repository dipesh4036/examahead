# 15 — Exam Calendar (`/exams/calendar`)

## Overview
Interactive Gujarat exam calendar built inside the `(dashboard)` shell using Forest & Brass tokens.

## Features
- **Views:** `Month`, `Week`, and `Agenda` (mobile defaults to readable Agenda view).
- **Navigation:** `Today` button (`2026-12-09`) and month/week steppers.
- **Event Types & States:** `application_start`, `application_close`, `fee_deadline`, `admit_card`, `exam`, `doc_verification`, `result`; statuses `confirmed`, `tentative`, `postponed`, `cancelled`.
- **Clash Detection:** Detects overlapping `exam` time windows on the same `dateIso` and highlights both the top alert banner and affected calendar slots.
- **Filters & Sync:** Authority filter, event-type filter, and `My tracked exams` filter synchronized with `DashboardContext`.
- **Event Drawer & `.ics` Export:** `EventDetailDrawer` displays full event details, clash warning, link to `/jobs/[slug]`, official notification link, track toggle, and single/bulk RFC 5545 `.ics` export (`src/features/calendar/utils/ics.ts`).
