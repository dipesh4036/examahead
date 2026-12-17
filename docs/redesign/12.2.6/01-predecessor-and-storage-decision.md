# Phase 12.2.6 — Predecessor & Storage Decision

- **Predecessor Commits:** `8cd51600fd8e529e06d77deddd0ad8b2e4a94bb1` (Phase 12.2.5, CI ✓ `5011587...`) and `d965cc997df3876583dba5a3b406531e0d46910d` (UI cleanup).
- **Storage Provider Decision:** **Cloudflare R2 Standard** (`src/server/materials/storage/r2.ts`) via zero-dependency AWS SigV4 presigned PUT/GET + `fetch` (no `@aws-sdk/client-s3` bloat).
  - Free monthly allowance (per official Cloudflare R2 docs): `10 GB-month` storage, `1M` Class A ops, `10M` Class B ops, `$0` direct egress.
  - Application budget caps (`src/server/materials/policy.ts`): `10 MiB` max PDF, `5` attempts/user/IST day, `50 MiB` active/user, `5 GB` global active+pending+deleting cap.
  - **Feature Flags Default OFF:** `MATERIALS_ENABLED=false`, `MATERIALS_UPLOADS_ENABLED=false`, `MATERIALS_DOWNLOADS_ENABLED=false` (returns `503 FEATURE_DISABLED` until owner activates R2 & approves Phase 12.2.7/12.2.8).
