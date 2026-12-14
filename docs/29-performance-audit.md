# ExamAhead — Phase 10 Performance & Free-Tier Infrastructure Audit

**Date:** 09 Dec 2026  
**Budget:** ₹0 / month (Vercel Hobby + Neon Free + Gemini Free Tier).

---

## 1. Laboratory Performance Measurements (`http://localhost:3100`)

> **Important Distinction:** The numbers below are **local production-build headless Chromium laboratory measurements** (`next start -p 3100`), not real-user field/CrUX metrics. Network latency to Mumbai/Neon in production will add ~40–150 ms TTFB.

| Route | TTFB (ms) | FCP (ms) | DOM Interactive (ms) | Load (ms) | Target Status |
|---|---|---|---|---|---|
| `/` | 19 | 144 | 113 | 165 | Within ≤ 2.5s LCP budget |
| `/login` | 11 | 380 | 45 | 46 | Within ≤ 2.5s LCP budget |
| `/jobs` | 5 | 68 | 627 | 627 | Within ≤ 2.5s LCP budget |
| `/updates` | 19 | 56 | 482 | 483 | Within ≤ 2.5s LCP budget |
| `/exams` | 4 | 28 | 173 | 173 | Within ≤ 2.5s LCP budget |
| `/exams/calendar` | 5 | 44 | 150 | 150 | Within ≤ 2.5s LCP budget |
| `/preparation` | 5 | 32 | 166 | 166 | Within ≤ 2.5s LCP budget |

- **CLS & Fonts:** `next/font` bundles Inter/Geist/Noto Sans Gujarati locally with `display: swap`, avoiding external font waterfall shifts.
- **Caching & Isolation:** `cacheComponents: true` is enabled in `next.config.ts`. Dynamic personalized routes (`/dashboard`, `/jobs` with user profile, `/me/*`, `/admin/*`) stream inside `<React.Suspense>` per-request and are never cached across users.
- **Database Pooling:** `src/lib/db.ts` uses the singleton `PrismaClient` pattern (`globalForPrisma.prisma`) with Neon pooled `DATABASE_URL` (`pgbouncer`) and `DIRECT_URL` for migrations.

---

## 2. Free-Tier Infrastructure Limits & Consumption Estimates

| Service | Free-Tier Constraint | Current Usage / Mitigation |
|---|---|---|
| **Vercel Hobby** | Daily cron limit (1x/day per cron job), 10s–60s serverless execution window | `vercel.json` runs `/api/cron/sync-sources` once daily (`0 2 * * *`, `bom1` Mumbai); `maxItemsPerSource` & `maxPdfExtractions` bound execution under timeout |
| **Neon PostgreSQL** | 0.5 GB storage, 190 compute hours/month | Current 42-table schema + 26 records uses < 15 MB; connection singleton prevents pool exhaustion |
| **Gemini Free Tier (`gemini-3.5-flash-lite`)** | ~15 RPM / bounded daily RPD, transient HTTP 503 during peak | SHA-256 deduplication in `SourceDocument` + `ExtractionJob` avoids re-extracting unchanged PDFs; bounded 2-retry exponential backoff handles transient 503s |
