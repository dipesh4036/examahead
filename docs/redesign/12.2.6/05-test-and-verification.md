# Phase 12.2.6 — Test & Verification Evidence

- **TDD RED → GREEN:** `src/server/__tests__/phase12-2-6-materials.test.ts` initially failed on missing `@/features/materials/schema`, then passed all unit tests + isolated PostgreSQL 18 integration tests (upload → quarantine → scan gate → privacy DTO → owner isolation → daily quota).
- **Full `bun test` (with isolated PostgreSQL 18 on `127.0.0.1:55432`):** **`123 pass, 0 skip, 0 fail` (`750` assertions across `25` files)**.
- **Static & Build Checks:** `bun run arch:check` (`224` files, `0` violations), `bunx prisma validate`, `bunx prisma generate`, `bunx next typegen`, `bunx tsc --noEmit`, `bun run lint`, `bun run build` (`47/47` static pages + all 9 new API routes): **PASS**.
- **Phase 12.2.5 Closure Checks (ReUI, Completeness, Hallmark, Browser):**
  - `node .agents/skills/hallmark/scripts/sloplint.mjs` (`--scope component --json`) on `dashboard-view.tsx`, `new-recruitments.tsx`, `job-listing-card.tsx`, `exam-calendar-view.tsx`, `job-discovery-view.tsx`, and `updates-feed-view.tsx`: **`0 FAIL, 0 REFLEX, 0 WARN`**.
  - `bun run scripts/audit-phase-12-2-5.mjs` (Playwright + `axe-core` against isolated PostgreSQL 18): **`8/8` routes/viewports PASS** (`overflow: false`, `cls: 0`, `seriousViolations: []`, `consoleErrors: []`).
- **Limitations:** Real Cloudflare R2 smoke test and malware scanner worker are deferred until owner R2 activation & Phase 12.2.8.
