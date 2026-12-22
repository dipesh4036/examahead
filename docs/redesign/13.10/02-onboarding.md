# Phase 13.10 — Onboarding (`/onboarding`, `/api/onboarding`)

Branch: `feat/phase-13.10-auth-profile` · Baseline: `a552d7a` · Date: 2026-12-22

## Optional, short, skippable profile completion
- Fields (`src/features/onboarding/schema.ts`, `src/features/onboarding/i18n.ts`): date of birth, educational qualification (`10th`, `12th`, `graduate`, `postgraduate`, aligned with `src/features/eligibility/engine.ts`), degree/specialization, reservation category, preferred recruitment boards, preferred language (`en`/`gu`), plus `privacyConsent`.
- Every field has a short "Why we ask" explanation in English and Gujarati (`src/features/onboarding/components/onboarding-form.tsx`).
- All fields are optional; the form is skippable and does not block public browsing. Consent acknowledgement is required only when submitting personal data.
- **Never collected:** Aadhaar, phone number, ID numbers, or document uploads. Verified by schema tests.
- Dynamic age calculation from DOB; under-18 is rejected (`isAtLeast18YearsOld`, DPDP Act Section 9 minor safeguard preserved from Phase 13.6.1).
- `/onboarding` requires an authenticated session (`getOptionalSessionUser()`, redirect to sanitized `/login?callbackUrl=%2Fonboarding`); `/api/onboarding` has no `publicRegistrationEnabled` gate because it completes an existing user's profile.

## Submission
`POST /api/onboarding` calls `auth()`, validates with Zod, and persists via `upsertCandidateProfileForUser(userId, ...)` in `src/lib/dal.ts` with `where: { userId }` scoping. Errors render inline with Retry; loading uses `Skeleton`.
