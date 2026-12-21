# Phase 13.6.1 — Privacy & Data Flow Audit

Reviewed on: **2026-12-21**

## Collected Data Inventory

| Data Category | Source | Purpose | Public Exposure | Deletion / Control |
|---|---|---|---|---|
| Google OAuth (`name`, `email`, `image`) | Google OAuth | Authentication & session | Never exposed publicly | `DELETE /api/profile` |
| Candidate Profile (`fullName`, `dateOfBirth`, `gender`, `reservationCategory`, `gujaratDomicile`, `educations`, `workExperiences`, `certifications`) | User onboarding / `/me/profile` | Local eligibility guidance | Never exposed publicly or sent to Gemini | `PATCH /api/profile`, `POST /api/profile/consent`, `DELETE /api/profile` |
| Saved Jobs & Applications | User actions | Personal workspace tracking | Strictly `where: { userId }` | `DELETE /api/profile` |
| IP Addresses (Hashed) | Request headers | Distributed rate limiting | Hashed SHA-256 prefix in `ApiRateLimitBucket` | Short-window expiry |
| Sessions & Cookies | Auth.js v5 | Authenticated session | `HttpOnly`, `SameSite`, database strategy | Sign out / `DELETE /api/profile` |
| Community Materials | Disabled (`MATERIALS_ENABLED=false`) | N/A (disabled) | Blocked fail-closed | Disabled in production |

## Implemented DPDP Act, 2023 Controls
- **Data Export:** `GET /api/profile/export` returns downloadable JSON of all user-scoped records (`Cache-Control: no-store`).
- **Consent Withdrawal:** `POST /api/profile/consent` clears `CandidateProfile` attributes and sets `onboardingCompleted: false`.
- **Account Deletion:** `DELETE /api/profile` deletes sessions, OAuth accounts, and the `User` record transactionally.
- **Minor Protection (Section 9):** `isAtLeast18YearsOld()` in `src/features/onboarding/schema.ts` blocks onboarding if DOB indicates age < 18.
