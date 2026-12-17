# Phase 12.2.9 — Production Infrastructure Runbook (Owner Actions)

1. **Environment Variables (Local `.env` & Vercel Server Env):**
   - Set `MATERIALS_STORAGE_PROVIDER=b2`
   - Set `B2_ENDPOINT=https://s3.<region>.backblazeb2.com` (**must include `https://`**)
   - Set `B2_KEY_ID`, `B2_APPLICATION_KEY` (bucket-scoped, not master), `B2_BUCKET_NAME=examahead-materials`, `B2_REGION`
   - Keep `MATERIALS_ENABLED=false`, `MATERIALS_UPLOADS_ENABLED=false`, `MATERIALS_DOWNLOADS_ENABLED=false` until all gates pass.
   - Set `CRON_SECRET` (random >= 32 bytes) and private `CLAMD_HOST` / `CLAMD_PORT` when scanner host is provisioned.
2. **Backblaze B2 Console:**
   - Verify bucket `examahead-materials` is Private, SSE-B2 enabled, Object Lock disabled.
   - Configure Dashboard Caps & Alerts (no payment card required) and S3 CORS for exact verified origins (`https://examahead...`, `http://localhost:3000`), never `*`.
3. **Neon PostgreSQL Migrations:**
   - Review pending migrations (`20261217174114_phase12_2_6_community_materials`, `20261217180000_phase12_2_7_reservation_safety`, `20261217190000_phase12_2_8_cleanup_scanner_b2`) and take a Neon branch/snapshot before running `bunx prisma migrate deploy`. Never run `migrate reset` or `migrate dev` on production.
4. **Vercel Cron & Rollback:**
   - `vercel.json` runs `/api/cron/sync-sources` (`0 1 * * *`) and `/api/cron/cleanup-materials` (`30 2 * * *` / 08:00 IST).
   - **Rollback:** Set `MATERIALS_ENABLED=false`, `MATERIALS_UPLOADS_ENABLED=false`, `MATERIALS_DOWNLOADS_ENABLED=false` immediately; do not drop live DB tables.
5. **Authentication & Accessibility Sign-Off:**
   - Test real Google OAuth login, logout, two-account isolation, admin denial, and VoiceOver/TalkBack before enabling public materials access.
