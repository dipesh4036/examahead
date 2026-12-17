# 07 — Launch Gates, Accessibility & Performance Evidence

**Launch Decision:** **CONDITIONAL GO**  
All automated engineering, security, isolation, and accessibility checks pass; controlled public launch remains gated on the owner's manual OAuth, two-account browser check, physical screen-reader spot-check, and Vercel Hobby non-commercial compliance review.

---

## 1. Automated Isolated DB Browser & Performance Matrix (`scripts/audit-phase-11-11.mjs`)
Executed against disposable local PostgreSQL 18 (`127.0.0.1:55432`, `4/4` migrations applied):
- **Checks Executed:** `56` (all non-empty routes + populated/empty user fixtures; `4` detail-slug checks skipped because disposable DB had `0` pre-seeded `Exam`/`Update` rows).
- **Overflow / Axe / Console Errors:** `0` overflow, `0` serious/critical `axe-core` violations, `0` console/page errors.
- **Security Checks:** Cross-account `DELETE` returned `404`; `/design-system` in production returned `307`; unknown route returned `404`.
- **Lab Performance (`56` samples, unthrottled local production build):**
  - **LCP:** min `36ms`, median `116ms`, max `1440ms` (all `<= 2500ms`).
  - **CLS:** min `0`, median `0`, max `0.0582` (all `<= 0.1`).
  - **`/dashboard` samples:** `608ms` (`1440px` cold), `100ms` (`1440px` warm), `108ms` (`1440px` Gujarati), `216ms` (`390px` mobile).
  - **Root cause of earlier `5268ms` sample:** Cold remote Neon `ap-southeast-1` compute wake-up over WAN latency. These are local lab measurements, not field p75 Core Web Vitals.

---

## 2. Deployment, Plan & Free-Tier Gates
- **Vercel Cron (`/api/cron/sync-sources`):** Scheduled daily `0 1 * * *` UTC (`06:30 IST`) in `vercel.json`.
- **Vercel Hobby Plan Restriction:** Vercel Hobby is strictly for **non-commercial / personal** use; commercial or monetized public operation requires upgrading or moving to an eligible host before launch.
- **Firefox / WebKit Engines:** `BLOCKED` locally (not installed; Chromium verified).

---

## 3. Owner Manual Gate Checklist (Status: `BLOCKED` until owner executes)
1. **Google OAuth & Onboarding (localhost + deployed Vercel):**
   - Visit `/dashboard` signed-out → confirm redirect to `/login?callbackUrl=%2Fdashboard`.
   - Sign in with Google → complete all 5 onboarding steps → reload `/me/profile` and `/dashboard` → verify persistence → sign out.
2. **Two-Account Isolation:**
   - Sign in with a second Google account in a separate browser profile → confirm Account A's applications, saved jobs, documents, notifications, and profile are not visible or mutable, and non-admin cannot access `/admin/data-health`.
3. **Physical Assistive Technology Spot-Check:**
   - Test VoiceOver (iOS Safari) and TalkBack (Android Chrome) on `/jobs`, `/exams/calendar`, `/dashboard`, `/me/applications`, `/login`, and `/onboarding`.
4. **Live Neon Cleanup Approval:**
   - Review `docs/production/06-live-data-verification.md` and approve safe cleanup of the `28` non-recruitment rows, `14` legacy open rows, and `3` duplicate `GSSSB` pairs.
