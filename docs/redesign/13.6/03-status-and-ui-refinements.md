# Phase 13.6 — Status Correction & Detail Panel Refinement

- **Status Correction (`src/server/repositories/recruitment-repository.ts` & `dashboard-repository.ts`):**
  - Unknown deadlines (`applicationCloseIso === null`) no longer default to `"open"` — `deriveIstRecruitmentStatus` returns `"upcoming"` (rendered as `"Deadline pending"`).
  - Expired deadlines (`application_close < todayIstIso` in `Asia/Kolkata`) are classified as `"closed"` and excluded from the `Open` filter on `/jobs`.
- **Detail Panel Refinement (`src/features/dashboard/components/recruitment-detail-panel.tsx`):**
  - Removed duplicate `Published` and `Application deadline` rows from `<dl>` (already displayed in the header badge row and deadline banner).
  - Replaced the large missing-data `<Alert>` box with one compact single-line contextual note (`Not yet specified in official source: ...`).
