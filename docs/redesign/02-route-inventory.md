# ExamAhead — Route Inventory & Information Architecture (`02-route-inventory.md`)

**Total Route Files Audited:** `42` (`31` App Router pages, `1` root layout, `1` dashboard group layout, `10` API routes).

---

## 1. Current Route Classification Matrix

| Route | Group | Current Access Guard | Actual Unauthenticated Behavior (Verified) | Recommended Classification |
|---|---|---|---|---|
| `/` | Root | None | `200` (renders dev entry card) | **Public** (or redirect to `/jobs` / landing) |
| `/jobs` | `(dashboard)` | None | `200` (public discovery) | **Public** |
| `/jobs/[slug]` | `(dashboard)` | None | `200` (public details) | **Public** |
| `/updates` | `(dashboard)` | None | `200` | **Public** |
| `/updates/[category]` (7 routes) | `(dashboard)` | None | `200` | **Public** |
| `/updates/[slug]` | `(dashboard)` | None | `200` | **Public** |
| `/exams` | `(dashboard)` | None | `200` | **Public** |
| `/exams/[slug]` | `(dashboard)` | None | `200` | **Public** |
| `/exams/calendar` | `(dashboard)` | None | `200` | **Public** |
| `/preparation` | `(dashboard)` | None | `200` | **Public** |
| `/preparation/syllabus` | `(dashboard)` | None | `200` | **Public** |
| `/preparation/syllabus/[slug]` | `(dashboard)` | None | `200` | **Public** |
| `/preparation/papers` | `(dashboard)` | None | `200` | **Public** |
| `/login` | `(auth)` | Guest-intended | `200` | **Guest-only** (redirect authenticated users to `/dashboard`) |
| `/auth/error` | `(auth)` | None | `200` | **Public (Auth Error)** |
| `/onboarding` | `(auth)` | `requireAuthenticatedUser` | Redirects -> `/login?callbackUrl=%2Fonboarding` | **Auth Required (Pre-Onboarding)** |
| `/dashboard` | `(dashboard)` | `ProtectedGate` (`requireOnboardedUser`) | Redirects -> `/login?callbackUrl=%2Fdashboard` | **Onboarding Required** |
| `/me/applications` | `(dashboard)` | `ProtectedGate` | Redirects -> `/login?callbackUrl=%2Fme%2Fapplications` | **Onboarding Required** |
| `/me/saved` | `(dashboard)` | `ProtectedGate` | Redirects -> `/login?callbackUrl=%2Fme%2Fsaved` | **Onboarding Required** |
| `/me/notifications` | `(dashboard)` | `ProtectedGate` | Redirects -> `/login?callbackUrl=%2Fme%2Fnotifications` | **Onboarding Required** |
| `/me/documents` | `(dashboard)` | `ProtectedGate` | Redirects -> `/login?callbackUrl=%2Fme%2Fdocuments` | **Onboarding Required** |
| `/me/profile` | `(dashboard)` | `ProtectedGate` | Redirects -> `/login?callbackUrl=%2Fme%2Fprofile` | **Onboarding Required** |
| `/settings` | `(dashboard)` | `ProtectedGate` | Redirects -> `/login?callbackUrl=%2Fsettings` | **Onboarding Required** |
| `/admin/data-health` | `(dashboard)` | `requireAdminUser` | Redirects -> `/login?callbackUrl=%2Fadmin%2Fdata-health` | **Admin-only** |
| `/design-system` | Root | None | `200` | **Development-only** (gate behind `NODE_ENV !== "production"` or admin) |
| `/api/auth/[...nextauth]` | `api` | Auth.js handler | Handler | **API / Auth** |
| `/api/cron/sync-sources` | `api` | `CRON_SECRET` bearer check | `401` without secret | **API / Internal Cron** |
| `/api/admin/data-health` | `api` | `requireAdminApi` + CSRF + RateLimit | `401`/`403` | **API / Admin** |
| `/api/onboarding`, `/api/profile`, `/api/workspace/*` (7 routes) | `api` | `requireApiUser` + CSRF + RateLimit | `401` | **API / Authenticated** |

---

## 2. Information Architecture Findings

1. **Public vs. Authenticated Shell Mismatch [P1]:** Public routes (`/jobs`, `/updates`, `/exams`, `/preparation`) share `(dashboard)/layout.tsx` (`DashboardShell`), which displays `Overview` (`/dashboard`), `My Applications`, `Saved Resources`, and `Notifications` in the sidebar and bell/profile buttons in the header even to signed-out users. Clicking them bounces straight to `/login`.
   - *Recommendation:* Keep public navigation (`Jobs`, `Updates`, `Exams`, `Preparation`) primary, show a subtle `"Sign in"` CTA in the header when unauthenticated, and visibly mark or group workspace-only routes.
2. **Root `/` Entry Point [P1]:** Currently renders a development summary card (`"Development entry point for the Phase 03 application dashboard"`). Should become a clean public overview/redirect into `/jobs` (until the future landing page phase) so first-time visitors do not land on dev copy.
3. **Next.js 16 `proxy.ts` Consideration [P2]:** Light route pre-filtering (e.g. redirecting signed-in users away from `/login` or gating `/design-system` in production) can live in `proxy.ts`, while **keeping** `ProtectedGate` / `requireOnboardedUser` / `requireApiUser` server-side DAL checks as the authoritative security boundary.
4. **Component Inventory (`src/components/layout/`):** `src/components/layout/app-shell.tsx` (`298` lines) is an earlier shell duplicate alongside `DashboardShell` (`dashboard-view.tsx`). Consolidate during redesign so there is a single shell implementation.
