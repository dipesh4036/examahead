# Phase 13.6.1 — Final Launch Decision Matrix

Date: **2026-12-21**

> Technical verification (automated tests, security headers, fail-closed controls) is distinct from professional legal clearance.

| Capability | Decision | Rationale |
|---|---|---|
| **Public Read-Only Website** | **CONDITIONAL GO** | Security headers, CSP, disclaimer, legal routes, and emergency unpublish are verified; requires populating real Grievance Officer / owner contact details before public launch. |
| **Government Data Ingestion** | **NO-GO** | Fail-closed (`SOURCE_INGESTION_ENABLED=false`). GPSC prohibits reproduction/downloading without prior permission; GPRB/SEB/MUNICIPAL have TLS issues; remaining sources lack verified automated access permissions. |
| **Google Authentication** | **CONDITIONAL GO** | Auth.js v5 database sessions + fail-closed `AUTH_SECRET`/`DATABASE_URL` checks verified; requires Privacy Policy owner details before public user onboarding. |
| **User Profiles (DPDP Controls)** | **CONDITIONAL GO** | Data export, consent withdrawal, account deletion, and under-18 safeguard implemented; requires owner entity details and legal review. |
| **AI Extraction (Gemini Free Tier)** | **NO-GO** | Fail-closed (`GEMINI_PROCESSING_ENABLED=false`). Unpaid tier permits Google training/human review; must remain disabled for restricted/confidential docs until paid tier + source permissions exist. |
| **Community Materials** | **NO-GO** | Disabled (`MATERIALS_ENABLED=false`). Requires operational ClamAV, B2 private storage verification, and legal safe-harbor review. |
| **Commercial Monetization** | **NO-GO** | Government source policies (e.g., GPSC) prohibit commercial redistribution without explicit prior permission. |
