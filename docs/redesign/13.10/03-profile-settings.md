# Phase 13.10 — Profile & Account Settings (`/me/profile`, `/settings`)

Branch: `feat/phase-13.10-auth-profile` · Baseline: `a552d7a` · Date: 2026-12-22

## Delivered
- `src/app/(workspace)/me/profile/page.tsx` and `src/app/(workspace)/settings/page.tsx` require an authenticated user (`requireAuthenticatedUser`) with sanitized callback URL; `src/features/profile/server.ts` loads `getProfilePageData(userId)` strictly scoped to the session user.
- `src/features/profile/components/profile-workspace.tsx` renders one form-led ReUI `Frame`/`FramePanel` column in EN/GU: personal information, education, recruitment preferences, notification settings, eligibility preferences, data/consent actions, sign out. Native `<select>` controls were replaced by ReUI-compatible radio `ChoiceGroup` controls.
- Edit profile via `PATCH /api/profile` → `upsertCandidateProfileForUser`; notification preferences via `/api/workspace/notifications`; push subscriptions via `/api/notifications/push/subscribe` with same-origin + ownership checks.
- **Data export:** `GET /api/profile/export` → `exportUserPersonalData(userId)` returns only the authenticated user's data.
- **Consent withdrawal:** `POST /api/profile/consent` → `withdrawUserConsent(userId)` clears candidate profile data, resets `onboardingCompleted`, and removes notifications/push subscriptions via `unsubscribeAllPushForUser`.
- **Account deletion:** `DELETE /api/profile` → `deleteUserAccount(userId)` removes user-scoped sessions/accounts/user row in a transaction, relying on cascade for profile data.
- **Sign out:** `signOut()` from Auth.js, redirecting to `/`.
- Loading `Skeleton`, empty states with actions, and inline errors with Retry cover data regions.

## Breadcrumbs & navigation
`src/config/navigation.ts` includes `/login`, `/auth/error`, `/onboarding`, `/me/profile`, and `/settings` breadcrumb labels; existing sidebar and Deep Teal theme preserved.
