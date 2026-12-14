# ExamAhead — Phase 11.2: Access-Control Matrix (`07-access-control-matrix.md`)

| Route Pattern | Group | Access Level | `src/proxy.ts` Action | Authoritative Server Guard | Unauthenticated Behavior |
|---|---|---|---|---|---|
| `/` | Root | Public / Dynamic Entry | Pass | `getOptionalSessionUser()` | Redirects to `/jobs` (or `/dashboard` if signed in + onboarded, `/onboarding` if incomplete) |
| `/jobs`, `/jobs/[slug]` | `(public)` | Public | Normalizes `?auth=` -> `?authority=` | Optional session for eligibility | `200 OK` |
| `/updates`, `/updates/*` | `(public)` | Public | Pass | Public read | `200 OK` |
| `/exams`, `/exams/*` | `(public)` | Public | Pass | Public read | `200 OK` |
| `/preparation`, `/preparation/*` | `(public)` | Public | Pass | Public read | `200 OK` |
| `/login` | `(auth)` | Guest-oriented | Sanitizes `callbackUrl` | `getOptionalSessionUser()` | `200 OK` (redirects signed-in users to `callbackUrl` or `/onboarding`) |
| `/auth/error` | `(auth)` | Public | Pass | None | `200 OK` |
| `/onboarding` | `(auth)` | Auth Required | Pass | `requireAuthenticatedUser()` | Redirects to `/login?callbackUrl=%2Fonboarding` |
| `/dashboard` | `(workspace)` | Auth + Onboarded | Pass | `ProtectedGate` (`requireOnboardedUser`) | Redirects to `/login?callbackUrl=%2Fdashboard` |
| `/me/*` (`applications`, `saved`, `notifications`, `documents`, `profile`) | `(workspace)` | Auth + Onboarded | Pass | `ProtectedGate` (`requireOnboardedUser`) | Redirects to `/login?callbackUrl=...` |
| `/settings` | `(workspace)` | Auth + Onboarded | Pass | `ProtectedGate` (`requireOnboardedUser`) | Redirects to `/login?callbackUrl=%2Fsettings` |
| `/admin/data-health` | `(admin)` | Admin Only | Pass | `requireAdminUser()` | Redirects to `/login` (or `/dashboard` if non-admin) |
| `/design-system` | Root | Development Only | Redirects to `/jobs` in `production` | Env guard | `200 OK` in dev, `307 -> /jobs` in prod |
| `/api/auth/[...nextauth]` | `api` | Auth.js | Excluded by matcher | Auth.js handler | Handler response |
| `/api/cron/sync-sources` | `api` | Internal Cron | Excluded by matcher | `CRON_SECRET` Bearer check | `401 Unauthorized` |
| `/api/admin/data-health` | `api` | Admin API | Excluded by matcher | `requireAdminApi` + CSRF + RateLimit | `401` / `403` JSON |
| `/api/onboarding`, `/api/profile`, `/api/workspace/*` | `api` | Authenticated API | Excluded by matcher | `requireApiUser` + CSRF + RateLimit | `401 Unauthorized` JSON |
