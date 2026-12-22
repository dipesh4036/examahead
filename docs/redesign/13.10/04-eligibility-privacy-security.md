# Phase 13.10 — Eligibility, Privacy & Security

Branch: `feat/phase-13.10-auth-profile` · Baseline: `a552d7a` · Date: 2026-12-22

## Eligibility display (verified criteria only)
- Deterministic engine `src/features/eligibility/engine.ts` evaluates only verified job criteria (`mandatoryRulesVerified`).
- Profile badges (`src/features/profile/components/profile-workspace.tsx`): `Eligible / પાત્ર` (`success-light`), `Not Eligible / અપાત્ર` (`destructive-light`), `Needs Verification / ચકાસણી જરૂરી` (`warning-light`) with reasons.
- Incomplete profile data or unverified mandatory rules always force `Needs Verification`; no eligibility is ever guaranteed from partial data.

## Authorization & isolation
- All private routes (`/me/*`, `/settings`, `/onboarding`) use `requireAuthenticatedUser` / `getOptionalSessionUser` from `src/lib/dal.ts` and `sanitizeCallbackUrl`.
- All DAL reads/writes (`getCurrentCandidateProfile`, `upsertCandidateProfileForUser`, `exportUserPersonalData`, `withdrawUserConsent`, `unsubscribeAllPushForUser`, `deleteUserAccount`) scope by the authenticated `userId`; no cross-account access path exists.
- `enforceSameOrigin` + `readJsonWithLimit` guard API routes; `/api/notifications/push/subscribe` validates subscription ownership.
- `src/proxy.ts` preserves security headers and does not expose private user data; personal data is never rendered on public pages.

## Phase 13.6.1 legal protections preserved
Restricted-source ingestion (GPSC), PDF/OCR + Gemini redaction, community materials gates, source registry, emergency unpublish, independence disclaimer, DPDP Act Section 9 (under-18 rejection), and all fail-closed feature flags in `src/lib/feature-controls.ts` remain intact. Production DB was treated as read-only throughout verification; no migrations or writes were run against it.
