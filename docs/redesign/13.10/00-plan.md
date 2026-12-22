# Phase 13.10 — Authentication & User Profile (Plan)

Date: **2026-12-22**
Baseline: `a552d7a`
Branch: `feat/phase-13.10-auth-profile`

## 1. Parallel Subagent Ownership

| Agent | Scope | Owned Paths |
|---|---|---|
| 1 | Google OAuth and authentication | `src/auth.ts`, `src/app/(auth)/layout.tsx`, `src/app/(auth)/login/page.tsx`, `src/app/(auth)/auth/error/page.tsx`, `src/app/api/auth/[...nextauth]/route.ts`, `src/features/auth/**` |
| 2 | Onboarding UI | `src/app/(auth)/onboarding/page.tsx`, `src/app/api/onboarding/route.ts`, `src/features/onboarding/**` |
| 3 | Profile and account settings | `src/app/(workspace)/me/profile/page.tsx`, `src/app/(workspace)/settings/page.tsx`, `src/app/api/profile/**`, `src/features/profile/**` |
| 4 | Privacy and security | `src/lib/feature-controls.ts`, `src/lib/security.ts`, `src/lib/dal.ts`, `src/app/api/notifications/push/subscribe/route.ts`, `src/proxy.ts`, `.env.example` |
| 5 | Testing and accessibility | `src/server/__tests__/phase13-10-auth-profile.test.ts`, `src/server/__tests__/phase13-6-1-legal-security.test.ts`, `scripts/verify-phase13-10.mjs` |

Main agent: shared contracts, breadcrumbs (`src/config/navigation.ts`), legal doc alignment, integration, build/test/browser verification, screenshots, docs, commit and push.

## 2. ReUI Plan

1. **Surface:** operational (login, onboarding, profile/settings) + short form flow.
2. **Archetype:** form-led single-column `Frame` with `FrameHeader` + `FramePanel` sections.
3. **Container family:** Frame-led only; no nested cards, no decorative panels.
4. **Density:** default (`text-sm` body, `text-xs` meta), `min-h-11` touch targets, `>=16px` mobile inputs.
5. **Regions:** login (heading, Google sign-in, legal links, OAuth error Alert); onboarding (short why-field sections, consent, actions); profile (personal, education, recruitment preferences, notifications, eligibility, data/consent).
6. **States:** `Skeleton` loading, empty-with-action, inline error with Retry for each data region.
7. **Motion:** none beyond `transition-colors` hover/press; no entrance staggers.

## 3. Shared Contracts

- Google OAuth is the only auth provider; public browsing stays open; public registration is fail-closed by default (`PUBLIC_REGISTRATION_ENABLED === "true"` allows new Google account creation; existing accounts can always sign in).
- Onboarding is short and skippable: DOB, educational qualification, degree & specialization, reservation category, preferred recruitment boards, preferred language; each with a "Why we ask" explanation; no Aadhaar, phone, or document uploads.
- DPDP Act Section 9 minor safeguard preserved (`isAtLeast18YearsOld`); consent acknowledgement required for personal data processing.
- Eligibility uses the deterministic `src/features/eligibility/engine.ts` on verified rules only and forces `Needs Verification` for incomplete data.
- All personal data access is strictly user-scoped via session id and DAL `where: { userId }`.
- All Phase 13.6.1 legal protections preserved (restricted ingestion, PDF/OCR, Gemini, community materials, source registry, redaction, emergency unpublish, independence disclaimer).
