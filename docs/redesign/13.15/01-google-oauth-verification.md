# 13.15 — Google OAuth Configuration & Verification Checklist

## 1. Current Auth.js v5 Configuration

ExamAhead uses **Auth.js v5 (`next-auth`)** wired via [`src/app/api/auth/[...nextauth]/route.ts`](../../../src/app/api/auth/[...nextauth]/route.ts) (`export const { GET, POST } = handlers;`) and configured in [`src/auth.ts`](../../../src/auth.ts).

### Core Settings ([`src/auth.ts`](../../../src/auth.ts))

- **Adapter & Session Strategy:**
  - `adapter`: `isDatabaseConfigured() ? PrismaAdapter(prisma) : undefined` (uses `@auth/prisma-adapter` with `prisma` from `@/lib/db`).
  - `session.strategy`: `isDatabaseConfigured() ? "database" : "jwt"`. In production with `DATABASE_URL` configured, sessions are persisted in PostgreSQL via Prisma.
- **Host Trust (`trustHost`):**
  - Enabled when `NODE_ENV !== "production"` OR when any of `VERCEL`, `AUTH_URL`, or `AUTH_TRUST_HOST === "true"` is set.
- **Provider Registration:**
  - Controlled by `isGoogleOAuthConfigured()` in [`src/lib/env.ts`](../../../src/lib/env.ts), which requires `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`, and `AUTH_SECRET` to all be non-empty.
  - When configured, registers `Google({ clientId: process.env.AUTH_GOOGLE_ID!, clientSecret: process.env.AUTH_GOOGLE_SECRET! })`; otherwise `providers` is `[]`.
  - `serverEnvSchema` in [`src/lib/env.ts`](../../../src/lib/env.ts) validates optional `DATABASE_URL`, `DIRECT_URL`, `AUTH_SECRET` (minimum 16 characters), `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`, and `AUTH_URL` (valid URL).
- **Custom Pages:**
  - `signIn: "/login"`
  - `error: "/auth/error"`
- **Callbacks:**
  - `signIn({ user })`:
    1. **Production runtime fail-closed check:** When `NODE_ENV === "production"` and `NEXT_PHASE !== "phase-production-build"`, returns `false` if `!isDatabaseConfigured()` or `!process.env.AUTH_SECRET`.
    2. **Fail-closed `PUBLIC_REGISTRATION_ENABLED` guard:** When `isDatabaseConfigured()` and `!getProductionFeatureControls().publicRegistrationEnabled` (`PUBLIC_REGISTRATION_ENABLED !== "true"` in [`src/lib/feature-controls.ts`](../../../src/lib/feature-controls.ts)), queries `prisma.user.findUnique({ where: { email: user.email.toLowerCase() }, select: { id: true } })`. If no existing user record is found, `signIn` returns `false`, blocking new account creation via Google OAuth while allowing existing registered users to sign in.
  - `session({ session, user, token })`:
    - Populates `session.user.id = user?.id ?? token?.sub ?? ""` and `session.user.onboardingCompleted = Boolean(user?.onboardingCompleted ?? false)`.

### Auth Routes & Onboarding Enforcement

- **[`src/app/(auth)/login/page.tsx`](../../../src/app/(auth)/login/page.tsx):**
  - Checks `getOptionalSessionUser()`; redirects authenticated users to `safeCallback` (default `/dashboard`) if `onboardingCompleted` is `true`, or `/onboarding` if `false`.
  - Displays an **"Existing accounts only"** warning alert when `!registrationEnabled`.
  - Renders the Google Sign-In form (`signIn("google", { redirectTo: safeCallback })`) when `isGoogleOAuthConfigured()` is `true`, or a fallback unavailable alert otherwise.
- **[`src/app/(auth)/register/page.tsx`](../../../src/app/(auth)/register/page.tsx):**
  - Redirects authenticated users to `/dashboard` (if onboarded) or `/onboarding`.
  - Server action `handleGoogleRegister` requires `formData.get("consent") === "on"` (otherwise redirects to `/register?error=consent_required`) before calling `signIn("google", { redirectTo: "/onboarding" })`.
  - Passes `googleConfigured` and `registrationEnabled` to `RegisterForm`.
- **[`src/app/(auth)/onboarding/page.tsx`](../../../src/app/(auth)/onboarding/page.tsx):**
  - Redirects unauthenticated visitors to `/login?callbackUrl=%2Fonboarding` and already-onboarded users to `/dashboard`.
  - Passes `registrationEnabled` (`getProductionFeatureControls().publicRegistrationEnabled`) to `OnboardingForm`.
- **[`src/app/api/onboarding/route.ts`](../../../src/app/api/onboarding/route.ts):**
  - `POST` handler enforces `enforceSameOrigin(request)` (`403`), `auth()` session (`401`), distributed rate limiting (`onboarding:<userId>`, limit `10`, `429`), `isDatabaseConfigured()` (`503`), and `getProductionFeatureControls().publicRegistrationEnabled` (`503` `"Public registration is currently disabled."`) before validating with `onboardingSchema` and calling `upsertCandidateProfileForUser`.

---

## 2. Callback URLs (Localhost & Production)

| Environment | Origin | Auth.js Google OAuth Callback URL |
| --- | --- | --- |
| **Localhost** | `http://localhost:3000` | `http://localhost:3000/api/auth/callback/google` |
| **Production** | `https://examahead.in` | `https://examahead.in/api/auth/callback/google` |

> Ensure `AUTH_URL` in production matches `https://examahead.in` so Auth.js constructs the exact callback URL registered in Google Cloud Console.

---

## 3. Google Cloud Console Checklist

Perform these checks in **Google Cloud Console → APIs & Services → Credentials / OAuth consent screen** (do **not** commit or print secret values in repo docs or logs):

- [ ] **OAuth 2.0 Client ID (Web application)**
  - [ ] **Authorized JavaScript origins** includes:
    - `http://localhost:3000`
    - `https://examahead.in`
  - [ ] **Authorized redirect URIs** includes:
    - `http://localhost:3000/api/auth/callback/google`
    - `https://examahead.in/api/auth/callback/google`
- [ ] **Environment Variables (configured in deployment/local env, never printed)**
  - [ ] `AUTH_GOOGLE_ID` matches the Web Client ID.
  - [ ] `AUTH_GOOGLE_SECRET` matches the Web Client Secret.
  - [ ] `AUTH_SECRET` is set (≥ 16 characters).
  - [ ] `AUTH_URL` is set to `https://examahead.in` in production (`http://localhost:3000` locally if explicitly set).
- [ ] **OAuth Consent Screen Publishing Status**
  - [ ] **Testing** (while gated / pre-launch): Only Google accounts explicitly listed under **Test users** (up to 100) can complete Google's consent screen. Verify owner/QA test accounts are listed.
  - [ ] **In production** (before opening public signups): Switch publishing status from **Testing** to **In production** so any Google user can authenticate without being pre-listed as a test user.
- [ ] **App Verification & Branding Details (Consent Screen)**
  - [ ] Scopes are limited to basic non-sensitive sign-in scopes (`openid`, `email`, `profile`).
  - [ ] App name (`ExamAhead`), support email, and authorized domain (`examahead.in`) are configured.
  - [ ] Privacy Policy link (`https://examahead.in/privacy-policy`) and Terms of Service link (`https://examahead.in/terms-and-conditions`) are populated and reachable.

---

## 4. Verification Boundary: Isolated DB/Session vs. Live Google Consent Screen

| Verification Scope | Method & Status | What It Proves |
| --- | --- | --- |
| **Isolated DB / Session Verification** | **Tested** via automated tests / local DB checks against `PrismaAdapter`, `Session` table, `signIn` callback, `/login`, `/register`, `/onboarding`, and `POST /api/onboarding`. | Verifies database session creation/lookup, `onboardingCompleted` session hydration, fail-closed `PUBLIC_REGISTRATION_ENABLED` blocking of unknown emails in `signIn`, consent-checkbox enforcement on `/register`, and `503` guard on `POST /api/onboarding`. |
| **Live Google Interactive Consent Screen** | **Requires owner interactive login** in a real browser against `https://examahead.in/login` (and `http://localhost:3000/login`). | Verifies Google Cloud Console Client ID/redirect URI matching, OAuth consent screen publishing status / test-user membership, 2FA/passkey prompts, and end-to-end callback exchange at `/api/auth/callback/google`. Cannot be automated in headless CI without owner credentials. |

---

## 5. Production `PUBLIC_REGISTRATION_ENABLED` Guardrail

- `getProductionFeatureControls()` in [`src/lib/feature-controls.ts`](../../../src/lib/feature-controls.ts) is **fail-closed**: `publicRegistrationEnabled` is `true` **only** when `process.env.PUBLIC_REGISTRATION_ENABLED === "true"`.
- **`PUBLIC_REGISTRATION_ENABLED` must remain `"false"` in production until the owner explicitly opens public signups.**
- While `PUBLIC_REGISTRATION_ENABLED="false"`:
  - Existing users already present in PostgreSQL (`prisma.user`) can sign in with Google.
  - New/unregistered Google accounts are rejected by the `signIn` callback in [`src/auth.ts`](../../../src/auth.ts).
  - `/login` displays the `"Existing accounts only"` notice, and `POST /api/onboarding` returns `503` (`"Public registration is currently disabled."`).
