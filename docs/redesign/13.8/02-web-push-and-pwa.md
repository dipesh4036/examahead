# Phase 13.8 — Web Push Notifications & PWA

Date: **2026-12-22**

## 1. Architecture & Stack
- **Web Push:** Project-local `web-push` (`4.0.0`) with VAPID authentication, zero paid notification services.
- **PWA:** `src/app/manifest.ts` (`/manifest.webmanifest`, `display: "standalone"`, `theme_color: "#00675B"`), Deep Teal PNG icons (`public/icons/icon-192.png`, `public/icons/icon-512.png`), iOS `appleWebApp` metadata (`src/app/layout.tsx`), and Service Worker (`public/sw.js`).
- **Database Models (`prisma/schema.prisma` + `20261222162000_phase13_8_web_push_pwa`):**
  - `PushSubscription` (guest `userId: null` or authenticated, `endpoint`, `p256dh`, `auth`, `language: "en" | "gu"`, `boards[]`, category booleans, `active`, `failureCount`).
  - `NotificationDispatchQueue` (`dedupKey` unique constraint, `category`, `authorityCode`, `title`/`titleGu`, `body`/`bodyGu`, `targetUrl`, `status`, `attempts`, `nextRetryAt`).

## 2. Environment Variables & Setup Commands
Generate VAPID keys locally (never commit `VAPID_PRIVATE_KEY`):
```bash
bunx web-push generate-vapid-keys
```

Required environment variables (fail-closed `false` by default in production):
- `WEB_PUSH_ENABLED="false"` (set `"true"` only after verifying VAPID + source permissions)
- `VAPID_PUBLIC_KEY="<generated-public-key>"`
- `VAPID_PRIVATE_KEY="<generated-private-key>"` (server-only, never exposed to client)
- `VAPID_SUBJECT="mailto:<owner-contact-email>"`

## 3. Cron & Queue Dispatch
- Reuses existing Vercel free-plan daily cron `/api/cron/sync-sources` (no 3rd cron added to `vercel.json`) plus `POST /api/cron/dispatch-notifications` (protected by `CRON_SECRET`).
- `dispatchNotificationQueueBatch()` (`src/server/notifications/web-push.ts`) suppresses restricted/unpublished records, delivers in bounded batches, removes expired `404`/`410` subscriptions, and retries transient errors with exponential backoff.

## 4. Verification Results
- `bun run arch:check` (`213 files, 0 violations`), `tsc --noEmit`, `bun run lint` (`0 errors, 0 warnings`), `bun run build` (`69/69` pages): **PASS**
- `bun test` (isolated PostgreSQL 18): **154 pass, 0 fail** across 32 files (`851 expect()` calls), including `src/server/__tests__/phase13-8-web-push-pwa.test.ts`.
- **7-Viewport Playwright + `axe-core` (`260`–`2560px`):** `/notifications` and `/` passed with `0` overflow, `0` console errors, `0` serious/critical WCAG 2.1 AA violations, `/manifest.webmanifest` HTTP 200, `/sw.js` HTTP 200, and Header Bell Popover verified.
