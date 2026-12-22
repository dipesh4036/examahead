# Phase 13.14 — Production Runbook, Brand Prompts & Launch Decisions

## 1. Final Launch Decisions

| Surface / Capability | Decision | Reason & Required Guardrails |
|---|---|---|
| **Public Recruitment Website** (`/`, `/jobs`, `/updates`, `/exams`, `/preparation`) | **CONDITIONAL GO** | Technical UI, SEO (`robots.txt`, `sitemap.xml`), accessibility (`0` `axe-core` serious/critical), and source compliance filters are verified. **Condition:** Owner must populate Grievance Officer / Data Fiduciary details on `/contact` and `/privacy-policy` before public marketing launch. |
| **Google Authentication** (`/login`, `/onboarding`, `/auth/error`) | **CONDITIONAL GO** | `AUTH_GOOGLE_ID`/`AUTH_SECRET` configured, `login`/`onboarding` UI complete, `PUBLIC_REGISTRATION_ENABLED=false` enforced in `auth.ts` & `/api/onboarding`. **Condition:** Owner must verify live Google OAuth callback URL in Google Cloud Console (`https://<domain>/api/auth/callback/google`) and set `PUBLIC_REGISTRATION_ENABLED="true"` only when ready for public signups. |
| **Personal Workspace** (`/dashboard`, `/me/*`, `/settings`) | **GO (with OAuth)** | Saved jobs, application tracker, document checklist, DPDP export, consent withdrawal, and account deletion verified in isolated PostgreSQL + Playwright. |
| **Admin Panel** (`/admin/data-health`, `/admin/materials`) | **GO** | `requireAdminUser` (`401`/`403`), CSRF, optimistic concurrency, audit logs, and source compliance gates verified in browser & isolated DB. |
| **Automated Data Ingestion** (`/api/cron/sync-sources`) | **CONDITIONAL GO (Permitted Sources Only)** | Keep `SOURCE_INGESTION_ENABLED="false"` until owner confirms Vercel cron schedule & source permissions (`GPSC`, `GPRB`, `SEB`, `MUNICIPAL` remain blocked). |
| **PDF & Gemini Extraction** | **NO-GO (Keep Disabled)** | Keep `PDF_DOWNLOAD_ENABLED="false"`, `OCR_PROCESSING_ENABLED="false"`, `GEMINI_PROCESSING_ENABLED="false"` in Vercel until Vercel/worker OCR boundaries and raw PDF PII redaction are finalized. |
| **Web Push Notifications** | **NO-GO (Keep Disabled)** | `VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` are not configured; keep `WEB_PUSH_ENABLED="false"` until VAPID keys are generated and paginated dispatch is verified. |
| **Community Study Materials** (`/preparation/materials*`) | **NO-GO (Keep Disabled)** | **Do NOT enable.** Keep `MATERIALS_ENABLED="false"`, `MATERIALS_UPLOADS_ENABLED="false"`, `MATERIALS_DOWNLOADS_ENABLED="false"` until live ClamAV (`CLAMD_HOST`), B2 browser `PUT` CORS, and legal safe-harbor review are completed. |

## 2. Production Runbook (Exact Owner Actions)

1. **Vercel Environment Variables:**
   - Required now: `DATABASE_URL`, `DIRECT_URL`, `AUTH_SECRET`, `AUTH_URL=https://examahead.in`, `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`, `ADMIN_EMAILS`, `CRON_SECRET`.
   - Keep disabled (`"false"`) until cleared: `MATERIALS_ENABLED`, `MATERIALS_UPLOADS_ENABLED`, `MATERIALS_DOWNLOADS_ENABLED`, `PDF_DOWNLOAD_ENABLED`, `OCR_PROCESSING_ENABLED`, `GEMINI_PROCESSING_ENABLED`, `WEB_PUSH_ENABLED`, `RESTRICTED_SOURCE_PUBLICATION_ENABLED`.
   - Set `PUBLIC_REGISTRATION_ENABLED="true"` only when opening signups.
2. **Neon PostgreSQL Backup & Migrations:**
   - Create a Neon branch/snapshot before any release. Run `bunx prisma migrate deploy` (never `db push --force-reset`).
3. **Domain, DNS & Google OAuth:**
   - Point `examahead.in` & `www.examahead.in` to Vercel; add `https://examahead.in/api/auth/callback/google` in Google Cloud Console OAuth 2.0 Authorized Redirect URIs.
4. **Backblaze B2 (Verified `s3.eu-central-003.backblazeb2.com`):**
   - Keep bucket **Private** (`allPrivate`), enable Object Lock / Lifecycle rules for staging cleanup, and configure B2 CORS (`AllowedOrigins: ["https://examahead.in"]`, `AllowedOperations: ["s3_put"]`) before enabling uploads.
5. **ClamAV Worker (`CLAMD_HOST`, `CLAMD_PORT`):**
   - Provision a private/VPC `clamd` TCP service reachable from Vercel (or dedicated scanner worker) and test EICAR rejection before enabling `MATERIALS_UPLOADS_ENABLED`.
6. **VAPID Keys (Push):**
   - Generate via `bunx web-push generate-vapid-keys`, set `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT=mailto:support@examahead.in`, then enable `WEB_PUSH_ENABLED="true"`.
7. **Cron & Monitoring / Rollback:**
   - Ensure `CRON_SECRET` is set in Vercel (`vercel.json` cron headers). Monitor Vercel Function logs for `admin.*`, `cron.*`, and `5xx` spikes; rollback immediately by redeploying previous Vercel deployment or flipping feature flags to `"false"`.

## 3. Gemini Nano Banana Brand Identity Prompts (Independent, Non-Government)

Keep existing text wordmark & geometric PNG fallback icons (`/icons/icon-192.png`, `/icons/icon-512.png`) until owner approves final vector artwork. **Never** use Ashoka Pillar, Lions, government seals, or state emblems.

1. **Primary App Icon / Favicon (Deep Teal Minimalist):**
   > *"Minimalist flat vector app icon for 'ExamAhead', an independent Indian educational exam preparation platform. A geometric upward-pointing chevron combined with an open book page forming a subtle forward arrow, rendered in solid deep teal (#00675B) on a clean off-white background (#F6F8F7). Crisp 2px-equivalent geometric strokes, Swiss grid precision, zero gradients, zero 3D shadows, no government emblems or seals, centered composition suitable for 192px and 512px PWA icons."*
2. **Wordmark + Emblem Lockup (Header / OG Card):**
   > *"Clean modern editorial wordmark logo for 'ExamAhead' in geometric sans-serif typography (#182F32) paired with a compact deep teal (#00675B) bookmark-and-compass geometric mark on the left. Flat vector style, high contrast on light surface (#FFFFFF), calm trustworthy academic aesthetic, no stars, no glowing effects, no government motifs."*
