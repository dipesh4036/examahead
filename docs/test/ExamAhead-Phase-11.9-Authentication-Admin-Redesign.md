# ExamAhead — Phase 11.9: Authentication, Onboarding & Admin Redesign

Baseline: `4367a71a93dd73db669309efce97dc36c012fd25` (`main`). Verify the current HEAD and clean working tree before editing. CI baseline: https://github.com/dipesh4036/examahead/actions/runs/49612046668

## 1. Objective and scope

Deliver a professional, bilingual, accessible authentication and onboarding experience and a reliable, task-oriented admin data-health dashboard. Preserve the Modern Academic Workbench / Forest & Brass system, all existing routes, Next.js 16 App Router, Tailwind v4, shadcn/Base UI, Auth.js database sessions, Neon/Prisma and the ₹0 monthly budget. Do not build the marketing landing page or add unrelated features. No destructive production data edits.

## 2. Mandatory permanent design-skill workflow

Read `AGENTS.md`, `PRODUCT.md`, `DESIGN.md`, `ARCHITECTURE.md`, `skills-lock.json`, `docs/redesign/design-skill-workflow.md` and the prior Phase 11.8 audit. Read the actual installed `.agents/skills/*/SKILL.md` and relevant references before editing.

- Hallmark: app-scope preflight, before screenshots, restrained composition, semantic tokens, control states, kept wiring, sloplint and finish review.
- Astryx: accessible component anatomy and consistent variants. Keep Base UI/shadcn; do not install a competing runtime.
- Hairline UI: verify all seven recorded repair skills (`fix-mobile`, `fix-dark-leaks`, `fix-scroll`, `fix-buttons`, `fix-ui-lag`, `fix-3g`, `fix-ai-tells`), including their checksums and real device checks.
- 21st: use existing/free reference discovery for auth, stepper, form review and operational dashboard patterns. Do not copy another product's identity, install unreviewed snippets, publish project code, or use paid hosted generation.
- Unslop: perform the ordered critique/refinement passes, removing generic AI-design tells and repetitive copy.
- Impeccable: Operate mode for onboarding/admin, focused task UX for login; read craft-floor, adapt, onboard, audit, harden and critique references. If the context executable is blocked, follow its documented fallback; record this explicitly.
- Stageshow: reserved for the later product showcase. Do not substitute fake UI for actual working screens.

Preserve permanent rules and pinned skills. Verify missing skills against the already recorded official sources before reinstalling; no silent upgrades. Record a per-surface evidence matrix for all five requested skills plus Impeccable, identifying actual files, findings, changes, tests and unavailable tools. Never claim a tool executed when it did not. User requirements, data accuracy, security and accessibility outrank style rules.

## 3. Preflight and file-level inventory

Inspect the current source rather than assuming the previous report is correct. Capture before screenshots and list edit/create files. Relevant starting points:

- `src/app/(auth)/login/page.tsx`, `src/app/(auth)/onboarding/page.tsx`, `src/app/(auth)/auth/error/page.tsx`
- `src/features/auth/components/login-view.tsx`, `src/features/onboarding/components/onboarding-wizard.tsx`, `src/features/onboarding/schema.ts`
- `src/auth.ts`, `src/lib/dal.ts`, `src/lib/security.ts`, `src/lib/env.ts`, `src/proxy.ts`, `src/app/api/auth/[...nextauth]/route.ts`, `src/app/api/onboarding/route.ts`
- `src/app/(admin)/admin/data-health/page.tsx`, `src/features/admin/components/data-health-view.tsx`, `src/app/api/admin/data-health/route.ts`, relevant server repository/sync/extraction modules
- `src/components/layout/app-header.tsx`, locale preference utilities, existing UI primitives and relevant tests.

Read installed Next.js documentation before modifying framework APIs. Inventory actual authentication session strategy, OAuth callbacks, admin policy, data sources and action contracts. Use one shared layout and established tokens. Keep all existing working links, fields, handlers and test hooks unless a documented change is needed.

## 4. Login — premium, honest, simple

Replace the development-looking login surface with a focused, calm sign-in experience. Use real ExamAhead branding, a compact heading, a clear reason to sign in, one Google sign-in action, public browsing link, and accessible language/theme controls. Avoid hero marketing, fake statistics, decorative badges, oversized cards, stock art or official government branding.

Current code observations: `login-view.tsx` initializes locale to English rather than the shared preference and still renders `Phase 08 · Auth.js + Google OAuth`. Remove developer copy and eyebrow pill; use shared locale behavior across auth and app surfaces. Ensure no language flash or hydration mismatch. Use accurate Google branding and clear pending, cancellation, network failure and unavailable-service states. Disable repeated sign-in submissions while pending and recover from errors. If OAuth or database configuration is unavailable, show a user-friendly message, not a broken clickable action or secret configuration names. Keep public browsing accessible.

Preserve sanitized callback URLs and relevant deep-link query parameters. Allow only safe same-origin internal destinations; reject protocol-relative, external, encoded and looping auth destinations. Keep login and onboarding transitions consistent. Test signed-out, signed-in incomplete profile, signed-in completed profile and expired sessions. Do not alter authentication security for visual convenience.

## 5. Authentication error screen

Redesign `/auth/error` to share auth layout, bilingual copy and controls. Current page prints raw error codes and names of configuration variables; expose only safe recognized error categories and user-actionable recovery. Detailed errors belong in redacted server logs. Support retry, public jobs and safe return path where appropriate. No raw query strings, tokens, stack traces, provider secrets or environment values. Test unknown error, access denied, configuration unavailable and expired session.

## 6. Onboarding — five-step task-first flow

Preserve the existing five-step schema and real data contract. Audit all steps before changing the visual design. Introduce a compact progress indicator with accessible current-step text, readable grouped fields, predictable back/next controls, and an explicit final review. Use Geist Sans/Noto Sans Gujarati, clear form labels and restrained semantic colors. Desktop can use a focused form with a narrow progress rail; mobile uses a single column with compact progress and safe-area-aware actions. Do not hide the final action behind the mobile keyboard or footer.

- Translate all user-facing text, field labels, errors, options and review copy in English/Gujarati. Official identifiers remain unchanged.
- Clearly distinguish required and optional fields. Preserve unknown answers rather than assume General category, domicile, experience, qualifications or eligibility; if schema changes are necessary, document compatible migration and never invent candidate data. Explain why eligibility information is collected and that matching is informational.
- Do not collect Aadhaar, PAN, bank details or document scans. Keep personal drafts in component memory or existing authorized server persistence only; no PII in localStorage, URLs or analytics.
- Validate step-specific fields and the complete server payload with the actual schema. Focus first invalid field and preserve input when the request fails. Handle duplicate submissions, slow network, retry and navigating back. Make optional education/experience controls understandable.
- Preserve transactional profile and preference writes; mark onboarding complete only after successful database persistence. Refresh the server session/capabilities and redirect to the validated intended destination or dashboard. Test stale session state and prevent loops. Existing completed profiles must not be reset.

## 7. Admin data health — operational workbench

Design `/admin/data-health` around the real administrator's job: identify failed/stale sources, investigate queue and extraction issues, review evidence, and safely act. Do not invent metrics or expose administrative data to guests. Use dense readable tables and modest summary strips derived from the actual snapshot. Organize source health, recent sync runs, extraction queue, verification/review and operational errors as distinct sections if real data exists. Show last successful sync, current status, freshness and failure details only when backed by actual records. Distinguish unknown, not run, pending, failed and success.

- Use explicit IST timestamps, clear status labels (not color alone), real source names, contextual source/PDF links, and readable redacted errors. Do not turn missing counts into zero without a known measurement.
- Mobile: prioritized summary and stacked source rows or accessible locally scrollable tables, reachable actions, expandable details, no page-wide overflow. Do not duplicate the global shell or use nested decorative cards.
- Inspect `DataHealthView.triggerAction`: it currently awaits fetch then refreshes without checking the response. Validate status and response contracts, show scoped pending/success/error states, and refresh only after success or accepted work. Prevent duplicate actions and indicate whether a job is queued, running or completed. Never display success for an HTTP error.
- Preserve existing cron secret, job lease, quota, retries and rate-limit contracts. No unbounded sync action, automatic approval, paid calls or concurrent duplicate processing. Confirm consequential actions. Do not introduce destructive bulk tools or run real sync/approval against production just for tests.
- Review verification actions end-to-end. Require genuine source/evidence review before recording approval; no blind record-level VERIFIED if critical fields are unsupported. Preserve revision history and audit actor/time/action when available; clearly document limitations. Implement only necessary targeted changes, not another broad ingestion rewrite.

## 8. Auth and admin security acceptance gate

- Keep server DAL/API guards authoritative and `proxy.ts` lightweight. Validate admin role using trusted server identity/database role or explicitly configured verified-email policy; reconcile page, shell and API authorization. Never trust client capability flags, cookie presence or request-supplied userId/role as authorization.
- Inspect `src/auth.ts`: database configuration currently controls database-vs-JWT strategy and `trustHost: true`. Production must fail closed when required configuration is absent; review trusted host/origin and deployment configuration against Auth.js/Next.js docs. Do not enable guest/test fallback in production or disclose environment values.
- Audit onboarding/profile/admin mutation ownership, schema validation, CSRF, rate limits, error handling, no-store/private caching, session cookie security and logout/account switches. Keep OAuth state/PKCE and framework protections intact. Do not bypass checks to make a test pass.
- Test admin API unauthenticated 401, authenticated non-admin 403, malformed requests, failure paths, replay/double-click, and authorized success on an isolated fixture database. Test `/admin/data-health` unauthorized direct access and absence of privileged navigation/actions in guest and normal user shells.
- Verify real Google OAuth sign-in, onboarding, return path, logout and two-account isolation with owner-approved test accounts. Owner performs interactive login locally; never request passwords, OTPs, OAuth secrets or session tokens in chat or commit them. If unavailable, report BLOCKED and keep this separate from synthetic session testing.
- Use isolated PostgreSQL and synthetic accounts/sessions for deterministic browser tests. Fixture creation is test-only, guarded and never shipped as an auth bypass. Do not use production DB or real personal records. Remove test sessions, redact screenshot/log content, and verify account A cannot access account B's workspace via direct URLs/API IDs. Test read and mutation isolation, logout and back navigation.

## 9. Carry-forward fixes from actual screenshot review

Phase 11.8 mobile captures at 390px show the ExamAhead wordmark touching/overlapping the search control in the authenticated header. Fix with structural responsive layout, `min-w-0`, truncation or logo-only mode, and no clipped interactive controls. Test 320/360/390/430 in both locales, guest and authenticated states, including 200% zoom. Zero overflow alone does not prove visual correctness.

The committed profile screenshot displays an initial red full-name validation error; the report says `nameTouched` was fixed after capture. Re-capture after final code changes to establish whether the defect is resolved. Validate unknown/empty profile state without fabricated defaults or false completeness. Also recapture dashboard and populated workspace states using isolated synthetic sessions (clearly label them); previous screenshots largely show empty state. Do not imply real OAuth verification from fixtures.

## 10. Verification and screenshots

Run a real production-like build against isolated fixtures. Capture before/after of login, auth error, every onboarding step, admin data-health normal/empty/error/pending states, protected redirect and mobile header at 320, 360, 390, 430, 768, 1024, 1280, 1440 and 1920px, plus 640x360 landscape. Light/dark and English/Gujarati. Verify tab order, focus visibility/restoration, labels, error announcements, 44px touch targets, zoom, scrolling and keyboard-safe layout. WCAG 2.2 AA automated checks plus manual review; never claim full compliance solely from an automated check. Test slow network, reduced motion, and failure recovery.

Run Hallmark app-scope baseline/after `sloplint --render --kept` where supported; if render dependency unavailable, use actual Playwright captures and explicitly record that Hallmark render was not executed. Resolve all FAIL and document any justified REFLEX/WARN. Follow Impeccable fallback and Unslop critique. Apply all Hairline checks, report 21st references actually consulted and Astryx patterns used. Do not fabricate reports or install unnecessary runtime packages.

Run `bun run arch:check`, Prisma generation, `bunx next typegen`, `bunx tsc --noEmit`, lint, complete `bun test`, build and existing dependency/security CI checks. Add focused regression tests for auth errors, redirect validation, onboarding failures, admin action responses, access policy and account isolation. Do not weaken assertions, skip important integration tests silently or report a synthetic session as real Google OAuth. Check the final commit CI conclusion, not just local success.

## 11. Deliverables

Create `docs/redesign/14-authentication-admin.md` and `docs/redesign/screenshots/phase-11.9/`. Include route/access matrix, exact file changes, skill-by-surface evidence, baseline/after visuals, security and test results, screenshot provenance (fixture vs live), remaining blockers and owner OAuth test checklist. Include a clear PASS / FAIL / BLOCKED matrix. Preserve all previous reports and lockfiles. Commit and push verified changes to `main` following the established workflow; return final SHA and CI URL. No claims of complete launch readiness until actual OAuth and authorization gates are satisfied.

**Next phase:** 11.10 — Responsive & Accessibility Audit. Carry forward any unresolved issues explicitly; do not silently mark them complete.
