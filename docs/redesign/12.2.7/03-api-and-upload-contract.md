# Phase 12.2.7 — API & Upload Contract

## Additive Schema Changes
- Migration `20261217180000_phase12_2_7_reservation_safety` adds `requestFingerprint`, `reservedSealedKey` (unique), and `stagingCleanupAfterAt` to `MaterialUploadReservation`.

## Upload Lifecycle (Server-Authoritative)
1. **Init (`POST /api/materials/uploads`):**
   - Validates `createUploadReservationSchema` (`declaredBytes` 64 B–10 MiB, `mimeType: "application/pdf"`, `permissionToShare: true`, `noPiiAttestation: true`, `idempotencyKey`).
   - Computes SHA-256 `requestFingerprint` over `{ examId, stageId, title, description, category, language, declaredBytes }`.
   - Payload mismatch on existing key returns `409 IDEMPOTENCY_CONFLICT`.
   - Replays cap `signedPut` TTL by `min(expiresAt, signedPutExpiresAt, signedPutTtlSeconds)` and reject expired windows (`409 RESERVATION_EXPIRED` / `RESERVATION_NOT_ACTIVE`).
2. **Direct PUT (`useMaterialUpload` -> `putFileToSignedUrl`):**
   - Uses XHR `PUT` with browser-supplied `Content-Length` (never sets `Content-Length` header in JS), `90s` timeout, `AbortController`, and clear CORS/network error mapping.
3. **Complete (`POST /api/materials/uploads/[id]/complete`):**
   - Verifies `HEAD` byte length, streams bounded bytes (`readBoundedBytes` aborts on overshoot), validates PDF signature/active-content tokens, copies to pre-reserved `reservedSealedKey` (`copyImmutable` with ETag precondition), transitions atomically to `QUARANTINED` / `NOT_SCANNED`, and tracks `staging_cleanup_pending` / `orphan_cleanup_pending` on failure.

## Example Non-Secret Payloads
```json
// POST /api/materials/uploads (dummy IDs)
{
  "examId": "exam_gpsc_01",
  "stageId": "stage_prelims_01",
  "title": "GPSC Polity Revision Notes",
  "description": "Short constitutional summary",
  "category": "NOTES",
  "language": "EN",
  "declaredBytes": 24576,
  "mimeType": "application/pdf",
  "permissionToShare": true,
  "noPiiAttestation": true,
  "idempotencyKey": "00000000-0000-4000-8000-000000000001"
}
```
