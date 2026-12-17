# Phase 12.2.8 — Predecessor & Backblaze B2 Migration

- **Predecessor:** `a4eefa497c1423672364992635315670f9aba24c` (`origin/main`), CI `50123232650` (`success`).
- **Provider Decision:** Replaced Cloudflare R2 with **Backblaze B2** S3-compatible API (`examahead-materials` private bucket, no card/billing activation required).
- **Legacy Inventory:** Production `MATERIALS_*` flags were `false` throughout Phases 12.2.6–12.2.7; zero live student R2 objects existed. `src/server/materials/storage/r2.ts` was removed cleanly via `git rm -f`.
- **B2 Implementation (`src/server/materials/storage/b2.ts`):**
  - Uses `@aws-sdk/client-s3` + `@aws-sdk/s3-request-presigner` (`forcePathStyle: true`).
  - `getB2ConfigFromEnv()` fails closed on partial config, non-`b2` `MATERIALS_STORAGE_PROVIDER`, non-HTTPS `B2_ENDPOINT`, embedded credentials/path/query, or endpoint/region mismatch.
  - Note: Local `.env` currently has `B2_ENDPOINT` without `https://`; `validateB2EndpointAndRegion` intentionally rejects bare hostnames so owner must prefix `https://` in `.env` and Vercel env before live activation.
  - Removed R2-specific `If-None-Match: "*"` on `CopyObjectCommand` after live B2 smoke test returned `501 NotImplemented (Header: "If-None-Match")`; replaced with `headObject(destKey)` guard + `CopySourceIfMatch`.
