# Phase 12.2.8 — Storage Versioning, Quotas & Live B2 Smoke

- **Versioned Deletion Semantics:** Backblaze B2 buckets are versioned by default; an unversioned `DeleteObject` creates a delete marker (`HEAD` 404) while retaining older versions.
  - `MaterialStorageAdapter` now implements `listObjectVersions` (paginated `KeyMarker` + `VersionIdMarker`, exact-key filtering), `deleteObjectVersion`, `deleteAllVersionsOfKey`, and `verifyAllVersionsAbsent`.
- **Live B2 Smoke Test (Unique Disposable `smoke-test/<uuid>.pdf` Prefix, Cleaned in `finally`):**
  - `PUT` presigned URL: `200`
  - `HEAD`: `len: 67`, `hasEtag: true`, `hasVersion: true`
  - `readBoundedBytes`: `67` bytes
  - `copyImmutable`: `COPY_OK true`, `COPY_VERSION true`
  - `GET` presigned URL: `200`, `Cache-Control: private, no-store`, `Content-Disposition: attachment; filename="smoke.pdf"`
  - Unauthenticated direct URL: `401` (private bucket enforced)
  - `verifyAllVersionsAbsent`: `true` for both staging and sealed keys.
- **Quotas & Egress Caps:**
  - `MaterialQuotaLedger` upgraded to `BigInt` (`activeBytes`, `pendingBytes`, `deletingBytes`, `dailyEgressBytes`, `monthlyEgressBytes`, `dailyDownloads`) preventing `INT4` overflow on `5_000_000_000` (5 GB).
  - Conservative server-side egress caps (`500 MiB/day`, `10 GiB/month`) enforced fail-closed in `getSignedDownloadForMaterial`.
  - **Owner Dashboard Actions:** Configure Backblaze B2 Caps & Alerts, S3 CORS for exact deployment origins (no `*`), and scoped lifecycle cleanup on `smoke-test/` / old non-latest versions only.
