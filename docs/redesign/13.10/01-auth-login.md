# Phase 13.10 — Authentication & Sign-In (`/login`, `/auth/error`)

Branch: `feat/phase-13.10-auth-profile` · Baseline: `a552d7a` · Date: 2026-12-22

## Scope delivered
- Auth.js (`src/auth.ts`) with Google as the only configured OAuth provider (`isGoogleOAuthConfigured()`), Prisma adapter when `DATABASE_URL` is set, `/login` sign-in page and `/auth/error` error page.
- `src/features/auth/actions.ts` wraps `signIn("google", ...)` with a fail-closed guard, `src/features/auth/components/login-form.tsx` renders the ReUI form in EN/GU, and `src/features/auth/error-messages.ts` maps OAuth error codes to bilingual copy.
- `src/app/(auth)/layout.tsx` wraps only auth surfaces; `robots: { index: false, follow: false }` on `/login` and `/auth/error`.
- Privacy Policy, Terms & Conditions, and "Browse without signing in" links on `/login`; public browsing stays available without an account.

## Security decisions
- **Public registration is disabled by default.** `getProductionFeatureControls().publicRegistrationEnabled` is `env.PUBLIC_REGISTRATION_ENABLED === "true"` (`src/lib/feature-controls.ts`). In `signIn` callback, when registration is closed, only an existing user with the same email (case-insensitive `prisma.user.findFirst`) may sign in; new users are redirected to `/auth/error?error=RegistrationDisabled`. DB/secret failures fail closed.
- **Production runtime guard:** when `NODE_ENV === "production"` (outside build phase) and `DATABASE_URL` or `AUTH_SECRET` is missing, sign-in returns `false`.
- **Sanitized callbacks:** `sanitizeCallbackUrl()` (`src/lib/security.ts`) permits only safe internal paths, rejects external hosts, `//`, `\`, encoded backslashes, malformed URLs, oversized values, and `/login`/`/auth` loops; falls back to `/dashboard`. Used in `/login`, `/auth/error` redirects, `requireAuthenticatedUser()`, and `AppHeader`.
- **Expired session / OAuth errors:** `?expired=1` shows the expired-session notice; `/auth/error?error=...` shows contextual error copy plus retry and public-browse links.
- **Cache Components compatibility:** `/login` and `/auth/error` wrap `searchParams` access in `<Suspense>` with `Skeleton`-style fallbacks; `getOptionalSessionUser()` calls `await io()` before `auth()` so Auth.js CSRF nonce generation is request-time, not captured in prerendered HTML.

## Verification
See `05-verification.md` and `verification-playwright.json`. Real Google OAuth end-to-end sign-in was **not** executed because `.env` Google credentials were not verified/authorized for the local callback host; tests explicitly distinguish REAL logic checks from MOCKED/STATIC source assertions and do not fabricate an OAuth success.
