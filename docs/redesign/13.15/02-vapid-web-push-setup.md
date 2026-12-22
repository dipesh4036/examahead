# VAPID & Web Push Production Setup (`13.15`)

This document covers local VAPID key generation, Vercel environment configuration, the end-to-end Web Push notification architecture in ExamAhead, and the boundary between tested local/DB verification and live browser push delivery.

---

## 1. Local VAPID Key Generation

Generate a fresh ECDSA P-256 VAPID keypair locally using `web-push`:

```bash
bunx web-push generate-vapid-keys
```

This outputs a `Public Key` and a `Private Key` (URL-safe base64).

> **Security rules:**
> - **Never** print, paste, or log `VAPID_PRIVATE_KEY` in terminal transcripts, issues, PRs, or documentation.
> - **Never** commit `VAPID_PRIVATE_KEY` to `.env`, `.env.local`, or any tracked file in Git.
> - Store keys directly in your password manager / secret store and enter them straight into the Vercel project environment settings.
> - `VAPID_PUBLIC_KEY` is intentionally public (exposed via `GET /api/notifications/push/config` only when Web Push is enabled).

---

## 2. Vercel Environment Variables

Configure the following environment variables in **Vercel → Project Settings → Environment Variables** (Production, and Preview if testing push on preview deployments):

| Variable | Required | Value / Format | Notes |
| --- | --- | --- | --- |
| `VAPID_PUBLIC_KEY` | Yes | URL-safe base64 public key from `generate-vapid-keys` | Returned by `GET /api/notifications/push/config` when enabled. |
| `VAPID_PRIVATE_KEY` | Yes | URL-safe base64 private key from `generate-vapid-keys` | Server-only secret used by `webPush.setVapidDetails(...)`. |
| `VAPID_SUBJECT` | Yes | `mailto:notifications@<your-domain>` (or `https://<your-domain>`) | Contact URI sent in VAPID JWT `sub` claim. Falls back to `mailto:notifications@examahead.local` in `src/server/notifications/web-push.ts` if unset. |
| `WEB_PUSH_ENABLED` | Yes | `"true"` (or `"false"` to fail-closed disable) | Must be `"true"` **and** both `VAPID_PUBLIC_KEY` and `VAPID_PRIVATE_KEY` must be non-empty (`src/lib/feature-controls.ts`). |

### Fail-Closed Feature Control

In `src/lib/feature-controls.ts`, `getProductionFeatureControls()` computes:

```ts
webPushEnabled:
  env.WEB_PUSH_ENABLED === "true" &&
  Boolean(env.VAPID_PUBLIC_KEY?.trim() && env.VAPID_PRIVATE_KEY?.trim())
```

If any of `WEB_PUSH_ENABLED="true"`, `VAPID_PUBLIC_KEY`, or `VAPID_PRIVATE_KEY` is missing:
- `GET /api/notifications/push/config` returns `{ enabled: false, publicKey: null }` with `Cache-Control: no-store`.
- `POST /api/notifications/push/subscribe` returns `503` (`"Web Push notifications are currently disabled."`).
- `dispatchNotificationQueueBatch()` exits early with `{ enabled: false, eventsProcessed: 0, ... }`.

---

## 3. Notification Architecture & Behavior

### 3.1 Alert Categories & Preference Matching

`src/server/notifications/web-push.ts` defines five notification categories (`PushNotificationCategory`):

| Category | Subscription Flag | Typical Use |
| --- | --- | --- |
| `new_recruitment` | `newRecruitments` | New recruitment alerts |
| `app_deadline` | `appDeadlines` | Application deadline reminders |
| `exam_reminder` | `examReminders` | Upcoming exam date reminders |
| `call_letter_result` | `callLettersAndResults` | Admit card / call letter & result releases |
| `date_change` | `dateChanges` | Exam or application schedule changes |

`matchesSubscriptionPreferences(sub, event)` enforces:
1. `sub.active === true`.
2. Board filtering: if `sub.boards.length > 0`, `sub.boards.includes(event.authorityCode)` must be true; an empty `boards` array subscribes to all boards.
3. Category toggle: the matching boolean flag on the subscription must be `true`.

Bilingual delivery is resolved per subscriber during dispatch: when `sub.language === "gu"` and `ev.titleGu` is present, the payload uses `ev.titleGu` and `ev.bodyGu` (falling back to English `ev.body` if `bodyGu` is null).

### 3.2 Duplicate Prevention (`dedupKey`)

`queueNotificationEvent()` in `src/server/notifications/web-push.ts`:
- Suppresses unpublished events (`isUnpublished: true`) and restricted sources (`isSourceRestrictedFromPublicApi(input.authorityCode)`).
- Sanitizes `targetUrl` to a relative path starting with `/` (and not `//`), defaulting to `"/updates"`.
- Truncates `title`/`titleGu` to 140 characters and `body`/`bodyGu` to 240 characters.
- Inserts into `prisma.notificationDispatchQueue` with a unique `dedupKey`. If Prisma throws `P2002` (unique constraint violation), it returns `{ queued: false, duplicate: true }` without creating a duplicate queue item.
- During delivery, `ev.dedupKey` is also passed as `tag` in the JSON payload so `public/sw.js` passes `tag: payload.tag` to `self.registration.showNotification(...)`, preventing duplicate OS-level notifications for the same event.

### 3.3 Cron Dispatch, Cursor Pagination, Concurrency & Timeouts

`src/app/api/cron/dispatch-notifications/route.ts` (`maxDuration = 60`, `GET` and `POST`, `Cache-Control: private, no-store`) authenticates via `isAuthorizedCronRequest(request)` and calls `dispatchNotificationQueueBatch({ maxEvents: 10 })`:

- **Event batching:** Fetches up to `maxEvents` (default `10`, clamped `1..25`) from `notificationDispatchQueue` where `status` is `"pending"` or `"failed"`, `attempts < 5`, and `nextRetryAt` is `null` or `<= now`, ordered by `createdAt: "asc"`. Restricted sources are marked `"suppressed"`.
- **Cursor-based subscription pagination:** Iterates `prisma.pushSubscription.findMany` where `active: true`, ordered by `id: "asc"`, with `DEFAULT_SUBSCRIPTION_BATCH_SIZE = 100` (clamped `1..200`).
  - Tracks `deletedSubIds` across the batch so if the cursor record itself was deleted during `404`/`410` cleanup, the next page queries `id: { gt: cursor }` instead of `cursor: { id: cursor }, skip: 1` (preventing skipped or broken cursor pages).
- **Concurrency & timeout:** Eligible subscriptions on each page are dispatched in chunks of `DELIVERY_CONCURRENCY = 10` using `Promise.allSettled`. Each `webPush.sendNotification` call is wrapped in `sendWithTimeout(..., DEFAULT_DELIVERY_TIMEOUT_MS)` (`8000` ms), rejecting with `statusCode: 408` on timeout.
- **Retry backoff:** If any delivery in an event fails transiently (non-`404`/`410`), `sub.failureCount` is incremented and the queue event is marked `"failed"` with `attempts` incremented and `nextRetryAt = Date.now() + 60_000 * 2 ** nextAttempts`. If all deliveries succeed, the event is marked `"sent"` with `sentAt`.

### 3.4 Expired Subscription Cleanup (`404` / `410`)

When a push service responds with HTTP `404` (Not Found) or `410` (Gone), `dispatchNotificationQueueBatch()` adds `sub.id` to `deletedSubIds` and deletes the stale record via `prisma.pushSubscription.deleteMany({ where: { id: sub.id } })`, incrementing `expiredRemoved` in the batch summary.

### 3.5 Subscription Lifecycle & Unsubscribe (`DELETE /api/notifications/push/subscribe`)

`src/app/api/notifications/push/subscribe/route.ts` enforces `enforceSameOrigin`, `isDatabaseConfigured`, distributed rate limiting, and bounded JSON parsing (`readJsonWithLimit`):

- **`POST /api/notifications/push/subscribe`** (16 KiB limit, 15 req limit):
  - Requires `consent: true` (`subscribeSchema`).
  - Runs SSRF validation via `validatePushEndpointUrl()` (requires `https:`, rejects URL credentials, blocks private/internal hostnames and resolved private/internal IPs via DNS lookup).
  - Prevents hijacking another user's subscription (`existingSub.userId !== user?.id` → `403`).
  - Upserts `pushSubscription`, resetting `active: true`, `failureCount: 0`, `lastError: null`.
- **`PATCH /api/notifications/push/subscribe`** (16 KiB limit, 20 req limit):
  - Updates `language`, `boards`, and category booleans.
  - Requires either an authenticated session (`user?.id`) or the subscription's `auth` key (`401` otherwise).
- **`DELETE /api/notifications/push/subscribe`** (8 KiB limit, 20 req limit):
  - Validates `{ endpoint, auth? }` with `unsubscribeSchema`.
  - Requires either an authenticated session (`user?.id`) or the subscription's `auth` key (`401` otherwise).
  - Deletes matching subscriptions via `prisma.pushSubscription.deleteMany(...)` scoped to `user.id` (or `userId: null` + `auth` for anonymous subscribers).

### 3.6 Service Worker (`public/sw.js`)

- `install` / `activate`: calls `self.skipWaiting()` and `self.clients.claim()`.
- `push`: parses JSON payload (or falls back to truncated plain text), enforces relative `url` starting with `/` (default `"/updates"`), and calls `self.registration.showNotification(...)` with `/icons/icon-192.png` and `tag`.
- `notificationclick`: closes the notification, validates `safePath` starts with `/`, focuses and navigates an existing same-origin client window if open, or opens a new window via `self.clients.openWindow(safePath)`.

---

## 4. Verification Scope: Tested vs. Live Push Delivery

Keep this distinction explicit during release sign-off:

| Layer | Status / How Verified | Requirements |
| --- | --- | --- |
| **Cryptographic VAPID & Isolated DB Verification** | **Tested locally / in CI** against isolated DB and controlled/mocked push transport (`sendNotificationFn` / `allowLocalhostForTest`). Covers VAPID key/header signing, SSRF endpoint validation, `dedupKey` (`P2002`) deduplication, `batchSize = 100` cursor pagination, `10`-way concurrency & `8000ms` timeout handling, `404`/`410` subscription cleanup, `DELETE` auth/ownership, and `sw.js` click/payload handling. | Local test runner + isolated PostgreSQL test DB. |
| **Live Browser FCM / Apple Push (APNs) Delivery** | **Requires production/preview Vercel deployment** — cannot be fully exercised by isolated unit/DB tests because real browser push endpoints (`fcm.googleapis.com`, `web.push.apple.com`, `updates.push.services.mozilla.com`) require a live HTTPS origin, a registered browser Service Worker, and valid VAPID credentials. | `WEB_PUSH_ENABLED="true"`, `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, and `VAPID_SUBJECT` set in Vercel, plus an end-to-end browser opt-in and cron trigger on the deployed HTTPS origin. |
