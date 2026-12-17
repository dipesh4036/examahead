# Phase 12.2.7 — Tests & Visual Evidence

- **Backend & Regression Suite (`bun test` against isolated PostgreSQL 18 on `127.0.0.1:55432`):**
  - **`127 pass, 0 skip, 0 fail` (`775` assertions across `26` files)**, including `src/server/__tests__/phase12-2-6-materials.test.ts` and `src/server/__tests__/phase12-2-7-materials-ui-security.test.ts`.
- **Static, Typecheck, Lint & Build:**
  - `bun run arch:check`: `240` files scanned, `0` cycles, `0` boundary violations, `0` unsafe casts.
  - `bunx prisma validate`, `bunx prisma generate`, `bunx next typegen`, `bunx tsc --noEmit`, `bun run lint` (`0` errors, `0` warnings), `bun run build` (`51/51` static pages).
  - `sloplint.mjs` (`--scope component --json`) on all 7 materials components: **`0 FAIL, 0 REFLEX`**.
- **Playwright + `axe-core` Audit (`scripts/audit-phase-12-2-7.mjs`, isolated test flags ON in child process only):**
  - **`9/9` routes/viewports PASS** (`overflow: false`, `seriousViolations: []`, `consoleErrors: []`):
    - `guest-redirect-materials` -> `/login`
    - `non-admin-deny` -> `/dashboard`
    - `library-1440-light-en`, `library-390-mobile-gu`, `library-320-mobile`, `library-768-dark`
    - `upload-1440-light`, `mine-390-mobile`, `admin-1440-light`
  - Screenshots saved under `docs/redesign/screenshots/phase-12.2.7/` and matrix at `docs/redesign/12.2.7/browser-matrix.json`.
- **Blocked / Owner Launch Gates (Not Claimed Passed):**
  - Real Cloudflare R2 bucket CORS/Put/Get/Copy/Delete contract test (requires owner-configured test bucket).
  - Malware scanner worker & trusted `CLEAN` verdict pipeline (Phase 12.2.8).
  - Scheduled expiry/purge/orphan reconciliation worker (Phase 12.2.8).
  - Real Google OAuth login & VoiceOver/TalkBack device verification.
