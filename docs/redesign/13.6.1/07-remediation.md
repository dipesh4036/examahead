# Phase 13.6.1 — Remediation Summary

| Area | Remediation Implemented | File(s) |
|---|---|---|
| Source Compliance | Created 10-source compliance registry and fail-closed ingestion/PDF/Gemini gating | `src/server/compliance/source-registry.ts`, `src/server/ingestion/pipeline.ts` |
| Feature Controls | Added centralized fail-closed production feature flags | `src/lib/feature-controls.ts` |
| AI Data Minimization | Added PII/token redaction (`redactSensitiveTextForAi`) + fail-closed Gemini gate | `src/server/extraction/gemini-extractor.ts` |
| Legal Pages & Footer | Created `/privacy-policy`, `/terms-and-conditions`, `/disclaimer`, `/copyright-policy`, `/contact`, `/report-incorrect-information`, and `SiteFooter` | `src/components/layout/site-footer.tsx`, `src/app/(public)/*` |
| Attribution & Disclaimer | Added official source attribution + required independence disclaimer to `RecruitmentDetailPanel` | `src/features/dashboard/components/recruitment-detail-panel.tsx` |
| Privacy & DPDP Rights | Added `GET /api/profile/export`, `POST /api/profile/consent`, `DELETE /api/profile`, and under-18 onboarding check | `src/lib/dal.ts`, `src/app/api/profile/*`, `src/features/onboarding/schema.ts` |
| Reporting & Takedown | Added `POST /api/reports` (with honeypot + rate limit) and `POST /api/admin/unpublish` + repository suppression | `src/app/api/reports/route.ts`, `src/app/api/admin/unpublish/route.ts`, `src/server/repositories/*` |
