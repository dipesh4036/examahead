# 26 — Scheduled Synchronization & Admin Monitoring

## Vercel Cron (`vercel.json` & `/api/cron/sync-sources`)
- Configured for Mumbai region (`bom1`) and daily execution (`0 1 * * *`, compatible with Vercel Hobby plan limits).
- Authenticated via `Authorization: Bearer $CRON_SECRET` (returns `401` when missing/invalid).
- `runIngestionBatch()` prevents overlapping runs within 10 minutes and bounds items per source.

## Admin Monitoring (`/admin/data-health` & `/api/admin/data-health`)
- Protected by `requireAdminUser()` (`User.role === "admin"` or `ADMIN_EMAILS`).
- Displays source health, consecutive failures, pending verification queue, and controlled `retry_source` / `verify_recruitment` actions.
