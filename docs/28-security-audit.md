# ExamAhead — Phase 10 Security Audit

**Date:** 09 Dec 2026  
**Scope:** Authentication, authorization, headers, SSRF, rate limiting, secret hygiene, and dependencies.

---

## 1. Security Controls Implemented & Verified

| Control | Severity Addressed | Implementation | Verification |
|---|---|---|---|
| **HTTP Security Headers** | High | Added `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, and `Strict-Transport-Security` in `next.config.ts` | Verified live via `fetch("http://localhost:3100/jobs")` |
| **SSRF Domain Allowlist** | High | Added `isAllowedOfficialUrl()` in `src/server/sources/http-client.ts` & enforced before `fetch(item.pdfUrl)` in `src/server/ingestion/pipeline.ts` (HTTPS only, `.gov.in` / `.nic.in` / official Gujarat boards) | Verified via unit tests blocking `169.254.169.254`, `127.0.0.1`, `http://`, and non-gov domains |
| **API Rate Limiting** | Medium | Added `checkRateLimit()` in `src/lib/rate-limit.ts` on `/api/onboarding`, `/api/profile`, and `/api/admin/data-health` | Unit tested + bounded map size (`MAX_BUCKETS = 2000`) |
| **Auth & Cross-Account Isolation** | Critical | All `/api/workspace/*` and `/api/profile` routes require `auth()` and scope queries by `where: { userId: session.user.id }` | Unauthenticated requests return `401`; Neon DB test confirmed `userB` receives `0` rows of `userA` |
| **Admin Authorization** | Critical | `/api/admin/data-health` and `/admin/data-health` enforce `dbUser.role === "admin" || ADMIN_EMAILS` | Unauthenticated `GET` returns `405` / `401` |
| **Client Storage Hygiene** | High | Removed `localStorage` workspace PII & `sessionStorage` onboarding drafts; only `locale` & `sidebarCollapsed` remain in `localStorage` | Verified via `grep` across `src/` |
| **Auth.js Host Trust** | High | Added `trustHost: true` in `src/auth.ts` | Resolved `UntrustedHost` 500 on `/api/auth/session` |

---

## 2. Dependency & Secret Check

- `.env` is excluded from Git (`git status` verified; never committed).
- `bun audit` is unavailable in Bun `1.2.5`, and `npm audit` in `/tmp` failed lockfile generation for the Bun-managed workspace. Key security packages (`next@16.5.1`, `next-auth@5.0.0-beta.30`, `@prisma/client`, `zod@4.3.6`) are current; run `npm audit` or GitHub Dependabot alerts on the repository after pushing.

---

## 3. Remaining Interactive Verification Blocker

- **Google OAuth End-to-End Browser Flow:** `/api/auth/providers` confirms `google` OIDC is active, and `/login` renders cleanly, but interactive sign-in with a real Google account (consent screen -> `/onboarding` -> `/dashboard` -> logout/login persistence) requires manual user interaction in Google Cloud Console and the browser.
