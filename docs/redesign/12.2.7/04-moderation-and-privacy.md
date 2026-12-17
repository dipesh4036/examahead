# Phase 12.2.7 — Moderation, Privacy & Security Guarantees

- **Publicly Anonymous, Not Unauthenticated:** All student library, upload, owner, download, and report routes require authenticated + onboarded session (`ProtectedGate` / `requireMaterialsSession`), `noindex` metadata, and `Cache-Control: private, no-store` + `Referrer-Policy: no-referrer`.
- **DTO Minimization:** `PublicMaterialDto`, `OwnerMaterialDto`, and `AdminMaterialDto` never expose `uploaderId`, `email`, `storageKey`, `sha256`, original filenames, or reporter identities.
- **No False Anonymity / Malware Claims:** Upload Step 3 explicitly warns students that PDF text/metadata is not auto-scrubbed. No `Mark clean` or `Force approve` action exists in admin UI.
- **Retention & Download Bounds:**
  - `computeMaterialRetention` validates exact calendar days (rejecting e.g. `2026-02-30`), finite timestamps, and bounded `graceDays`.
  - `getSignedDownloadForMaterial` caps signed GET TTL by `min(accessExpiresAt, retentionDeadlineAt, signedGetTtlSeconds)` and rejects `< 1s` remaining.
  - `moderateMaterial` blocks `APPROVE` unless `scanVerdict === "CLEAN"`, `sha256` is present, retention/access deadlines are in the future, and sealed storage object size matches; requires `reasonCode` for `REJECT`/`HIDE`.
  - `requestOwnMaterialDeletion` uses atomic `(id, uploaderId, version)` CAS.
