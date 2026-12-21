# Phase 13.6.1 — Security Audit

Reviewed on: **2026-12-21**

## Verified Controls
- **Authentication & Authorization:** Auth.js v5 database sessions; `requireAuthenticatedUser`, `requireOnboardedUser`, and `requireAdminUser` in `src/lib/dal.ts`.
- **Admin Route Protection:** `/api/admin/data-health` and `/api/admin/unpublish` verify session, admin role/email, `enforceSameOrigin`, and distributed rate limits.
- **CSRF & Input Validation:** `enforceSameOrigin()` + `readJsonWithLimit()` + Zod schemas on all mutation endpoints.
- **XSS / SQLi Prevention:** Zero `dangerouslySetInnerHTML` or `eval(` in `src/`; Prisma parameterized queries throughout.
- **SSRF & TLS Protection:** `isAllowedOfficialUrl()`, DNS private/loopback/CGNAT blocking, max 3 redirect hops, streaming byte caps, and strict TLS verification (never bypassed).
- **Security Headers & CSP:** `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, `HSTS`, and strict `Content-Security-Policy` in `next.config.ts`.
- **Secrets & Repo History:** `.env*` is gitignored and absent from `git log` history.
- **Anti-Spam & Rate Limiting:** Distributed PostgreSQL rate limiting (`ApiRateLimitBucket`) + honeypot trap on `POST /api/reports`.
