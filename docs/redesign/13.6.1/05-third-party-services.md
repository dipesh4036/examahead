# Phase 13.6.1 — Third-Party Service Audit

Reviewed on: **2026-12-21**

| Service | Data Transmitted | Key Terms / Risk | Mitigation Implemented |
|---|---|---|---|
| **Google Gemini (Unpaid Free Tier)** | Notification text snippets only (when enabled) | Under Google Gemini API Additional Terms (unpaid tier outside EEA/UK/CH), prompts/files may be used for model improvement and human review. | `GEMINI_PROCESSING_ENABLED` defaults to `false` (fail-closed); `redactSensitiveTextForAi()` strips emails, phones, Aadhaar/PAN IDs, and query tokens; personal/restricted docs never sent. |
| **Google OAuth** | OAuth profile (`name`, `email`, `image`) | Standard Google Identity terms | Minimal scopes; fail-closed if `AUTH_SECRET` or `DATABASE_URL` missing in production. |
| **Vercel** | HTTP requests, SSR responses, server logs | Hosting & edge network | Structured logger (`src/lib/logger.ts`) redacts tokens, emails, and passwords; CSP & security headers in `next.config.ts`. |
| **Neon PostgreSQL** | Application & user workspace data | Managed PostgreSQL | TLS connection via `DATABASE_URL`; user-scoped DAL queries (`where: { userId }`). |
| **Backblaze B2** | Community materials (when enabled) | Object storage | Completely disabled (`MATERIALS_ENABLED=false`, `MATERIALS_UPLOADS_ENABLED=false`, `MATERIALS_DOWNLOADS_ENABLED=false`). |
| **GitHub Actions** | Source code & CI test fixtures | CI/CD runner | Runs against ephemeral isolated PostgreSQL only; no production credentials in repo. |
