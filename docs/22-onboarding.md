# 22 — Multi-Step Onboarding & Eligibility Engine

## Onboarding (`/onboarding`)
- Protected by `requireAuthenticatedUser("/onboarding")`; users with `onboardingCompleted: true` are redirected to `/dashboard`.
- 5 steps (`Personal`, `Education`, `Experience`, `Preferences`, `Review & Consent`) in `src/features/onboarding/components/onboarding-wizard.tsx`.
- Draft state is stored transiently in `sessionStorage` (never `localStorage`) and cleared upon submission.
- `POST /api/onboarding` validates payloads with `onboardingSchema` (`src/features/onboarding/schema.ts`) and atomically updates `CandidateProfile`, `Education`, `WorkExperience`, `Certification`, `UserPreferences`, and `User.onboardingCompleted`.

## Eligibility Engine (`src/features/eligibility/`)
- `evaluateCandidateEligibility(candidate, rules)` in `src/features/eligibility/engine.ts` deterministically evaluates:
  1. Age on official cutoff date (with category relaxation)
  2. Educational qualification
  3. Degree specialization
  4. Reservation category
  5. Work experience
  6. Gujarat domicile
  7. Required certifications (e.g. CCC, Typing)
- Returns `eligible`, `not_eligible`, or `needs_verification` with per-criterion explanations; never assumes missing rules or missing candidate fields.
