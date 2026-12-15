# Phase 11.9 — Authentication, Onboarding & Admin Redesign

**Baseline Commit:** `4367a71a93dd73db669309efce97dc36c012fd25` (`main`)  
**Design System:** Modern Academic Workbench — Forest & Brass (`DESIGN.md`, `PRODUCT.md`, `ARCHITECTURE.md`)

---

## 1. Route & Access-Control Matrix

| Route | Access Policy | Authoritative Guard | Redirect / Error Behavior |
|---|---|---|---|
| `/login` | Guest-oriented | `getOptionalSessionUser()` + `sanitizeCallbackUrl()` | Authenticated incomplete -> `/onboarding`; authenticated complete -> sanitized `callbackUrl` (`/dashboard` fallback); rejects `/login` & `/auth/error` loops |
| `/auth/error` | Public | Safe category whitelist (`Configuration`, `AccessDenied`, `Verification`, `SessionRequired`, `Default`) | Never echoes raw query strings, stack traces, or env variable names |
| `/onboarding` | Auth required | `requireAuthenticatedUser("/onboarding")` | Unauthenticated -> `/login?callbackUrl=%2Fonboarding`; already onboarded -> `/dashboard` |
| `/admin/data-health` | Admin only | `requireAdminUser("/admin/data-health")` + API `401`/`403` | Unauthenticated -> `/login`; non-admin API -> `403 Forbidden`; unauthenticated API -> `401 Unauthorized` |

---

## 2. Exact File Changes

- **Auth & Security:**
  - `src/auth.ts`: Restricted `trustHost` in production runtime to Vercel / configured `AUTH_URL` / `AUTH_TRUST_HOST`, and fail-closed `callbacks.signIn` when DB or `AUTH_SECRET` is absent in production runtime.
  - `src/lib/security.ts`: Updated `sanitizeCallbackUrl` to reject looping `/login` and `/auth/error` destinations.
  - `src/app/(auth)/layout.tsx`: Added `UiPreferencesProvider` so `/login`, `/auth/error`, and `/onboarding` share `examahead:locale` with the rest of the app with zero console errors.
  - `src/features/auth/components/login-view.tsx`: Removed `Phase 08` copy, eyebrow badge, hardcoded hexes, and env variable names; added shared EN/GU locale, safe error mapping, and `motion-reduce:animate-none`.
  - `src/features/auth/components/auth-error-view.tsx` & `src/app/(auth)/auth/error/page.tsx`: Bilingual recovery view with safe category mapping only.
- **Onboarding:**
  - `src/features/onboarding/components/onboarding-wizard.tsx`: Full EN/GU bilingual 5-step wizard with desktop progress rail, mobile compact stepper, explicit reservation category & domicile selection (no invented defaults), focus-on-first-invalid-field validation, and draft preservation on failure.
- **Admin Data Health:**
  - `src/features/admin/components/data-health-view.tsx`: Added 4-stat summary strip, `res.ok` HTTP response validation and scoped status/error banners, `Asia/Kolkata` IST timestamps, `"succeeded"`/`"healthy"` badge support, `Recent Sync Runs` & `Open Verification Issues` panels, mobile stacked cards, and confirmation dialog before `verify_recruitment`.
  - `src/app/api/admin/data-health/route.ts`: Verified `404` on missing recruitment and `400` when marking `VERIFIED` without `sourceUrl` or attached `documents`.
- **Carry-Forward Fixes:**
  - `src/components/layout/app-header.tsx`: Hid mobile wordmark below `480px` (`max-[480px]:hidden`) with `flex-1` left container to eliminate `390px` header overlap.
  - `src/features/workspace/components/profile-view.tsx`: Re-captured `/me/profile` confirming `nameTouched` fix eliminated the initial-load validation error.

---

## 3. Skill-by-Surface Evidence Matrix

| Surface | Hallmark (`modern-minimal`, `app`) | Astryx / System Anatomy | Hairline UI (`fix-*`, verified SHA-256) | 21st / Unslop | Impeccable (`Operate` / fallback) |
|---|---|---|---|---|---|
| `/login` | Semantic `bg-primary`, `:focus-visible`, `motion-reduce:animate-none`, no em-dashes | `Button`, `ThemeToggle`, `ExamAheadLogo` | `min-h-dvh`, `min-h-11` targets, disabled when unconfigured | Removed eyebrow badge & dev copy | Focused single-action task UX, bilingual |
| `/auth/error` | Clean card hierarchy, semantic tokens | `Card`, `Button`, `ThemeToggle` | `min-h-11` recovery links, dark-mode safe | Removed raw error code & env var leaks | Clear recovery paths (`/login`, `/jobs`) |
| `/onboarding` | `:focus-visible`, `motion-reduce:animate-none` | `FormField`, `Select`, `Checkbox`, `Badge` | `pb-[env(safe-area-inset-bottom)]`, `text-base` mobile inputs | Removed assumed General/domicile defaults | Focuses first invalid field, preserves draft on error |
| `/admin/data-health` | `sloplint`: 0 FAIL, 0 WARN; `font-mono` restricted to figures/codes | `Table`, `Dialog`, `Badge`, `EmptyState` | `md:hidden` stacked cards, `0` overflow at `390px` | Dense operational workbench, no decorative cards | `res.ok` checks, IST timestamps, verify confirmation |
| `AppHeader` (`320–430px`) | Clean mark-only mobile brand | `ExamAheadLogo`, `Button` | `0` overflow across `320/360/390/430px` | Removed `390px` wordmark collision | All 5 mobile controls reachable (`>= 44px`) |

*Note: Impeccable CLI `context` executable is blocked by workspace sandbox (`operation not permitted`); `PRODUCT.md`, `DESIGN.md`, and `Operate` mode rules were applied directly. Hallmark `--render` was skipped because `puppeteer-core` is not installed; Playwright Chrome captures were inspected directly instead.*

---

## 4. Verification & PASS / FAIL / BLOCKED Matrix

| Gate / Check | Status | Evidence |
|---|---|---|
| `bun run arch:check` | **PASS** | 194 files scanned, 0 cycles, 0 boundary violations, 0 unsafe casts |
| `bunx prisma generate && bunx next typegen && bunx tsc --noEmit` | **PASS** | 0 TypeScript errors |
| `bun run lint` | **PASS** | 0 ESLint errors, 0 warnings |
| `bun test` | **PASS** | 87 pass, 0 fail across 17 files (531 expect() calls), including `phase11-9-auth-admin.test.ts` |
| `bun run build` | **PASS** | 43/43 Next.js routes built |
| Hallmark `sloplint` | **PASS** | 0 FAIL, 0 WARN across audited Phase 11.9 views (`0` FAIL, `5` button-variant REFLEX, `0` WARN) |
| Playwright (`320–1440px`, synthetic isolated DB sessions) | **PASS** | 0 horizontal overflow, 0 console errors; `/admin/data-health` unauth redirect (`/login`) + API `401` (unauth) & `403` (non-admin) verified |
| Real Google OAuth interactive sign-in & two-account live test | **BLOCKED** | Requires owner local browser interaction with Google OAuth credentials (cannot be executed by headless synthetic fixtures) |

### Owner Local Google OAuth Checklist
1. Ensure `DATABASE_URL`, `AUTH_SECRET`, `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`, and `ADMIN_EMAILS` are configured in `.env.local` (with `http://localhost:3000/api/auth/callback/google` in Google Cloud Console).
2. Sign in on `/login` with a non-admin Google account -> verify redirect to `/onboarding`, complete all 5 steps, verify persistence on `/me/profile` and `/dashboard`, and confirm `/admin/data-health` returns `403`/redirects.
3. Sign out, sign in with a second Google account -> confirm zero cross-account data leakage on `/me/applications`, `/me/saved`, and `/me/profile`.
4. Sign in with an `ADMIN_EMAILS` account -> verify `/admin/data-health` loads and actions return `200`.
