# Phase 12.2.6 — Schema & API Contract

## 1. Additive Prisma Migration (`20261217174114_phase12_2_6_community_materials`)

- **Models:** `CommunityMaterial`, `MaterialUploadReservation`, `MaterialReport`, `MaterialModerationEvent`, `MaterialQuotaLedger`, `ExamCompletionEvidence`.
- **Enums:** `MaterialCategory`, `MaterialLanguage`, `MaterialStatus` (`RESERVED → QUARANTINED → PENDING_REVIEW → APPROVED / REJECTED / HIDDEN / EXPIRED → DELETE_PENDING → PURGED`), `MaterialScanVerdict` (`NOT_SCANNED`, `CLEAN`, `INFECTED`, `SCAN_FAILED`), `MaterialRetentionState`, `ReservationState`, `MaterialReportReason`, `MaterialReportStatus`.
- **Rollback Plan:** Disable `MATERIALS_*` env flags; additive tables remain dormant without affecting any existing tables.

## 2. Authenticated API Routes (`Cache-Control: private, no-store`)

- `GET /api/materials` — Onboarded signed-in students; returns `PublicMaterialDto` (`authorLabel: "Anonymous"`, `APPROVED` + `CLEAN` + non-expired only).
- `POST /api/materials/uploads` — Onboarded + CSRF origin + rate limit + atomic `Serializable` quota reservation → 5-min signed PUT URL.
- `POST /api/materials/uploads/[id]/complete` — Owner-only idempotent finalize (`headObject` size check, PDF validation, SHA-256, immutable `sealed/` copy, `QUARANTINED` + `NOT_SCANNED`).
- `GET /api/materials/me` — Owner-only submission status list (no `storageKey`).
- `GET /api/materials/[id]/download` — Onboarded signed-in; 60s `Content-Disposition: attachment` signed GET (clamped to `accessExpiresAt`).
- `DELETE /api/materials/[id]` — Owner-only; transitions to `DELETE_PENDING` (retains key until physical deletion verified).
- `POST /api/materials/[id]/report` — Signed-in unique-per-reporter spam-guarded report.
- `GET /api/admin/materials` & `POST /api/admin/materials/[id]/moderate` — Admin-only; CAS `version` + `MaterialModerationEvent`; blocks `APPROVED` when `scanVerdict !== "CLEAN"`.
