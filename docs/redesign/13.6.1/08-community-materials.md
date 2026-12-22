# Phase 13.6.1 — Community Materials Gate

Status: **DISABLED (NO-GO FOR LAUNCH)**

All community upload, sharing, and download features remain fail-closed (`MATERIALS_ENABLED=false`, `MATERIALS_UPLOADS_ENABLED=false`, `MATERIALS_DOWNLOADS_ENABLED=false`) via `getMaterialsFeatureFlags()` (`src/server/materials/policy.ts`) and `getProductionFeatureControls()` (`src/lib/feature-controls.ts`).

Required before enabling:
1. Operational ClamAV malware scanning (`CLAMD_HOST`) verified in production worker.
2. Copyright moderation & takedown SLA staffed and verified.
3. Private Backblaze B2 bucket + signed URLs verified.
4. Legal counsel sign-off on intermediary safe-harbor compliance.
