# Phase 12.2.1 — Baseline & UX/Code Audit

**HEAD:** `9bdf3d2e068d1ecc6d3b1eccbc49e529cbbdad4b` (`main`)  
**Runtime:** Bun `1.2.5`, Node `v24.19.0`, Next.js `16.5.1` (Turbopack), React `19.3.1`, Prisma `6.12.0`, Tailwind CSS `4.3.3`  
**Missing Local References:** `ExamAhead-UI-Templates.html` and `ExamAhead-Final-Research.md` were not found in the repository; the Phase 12.2.1 specification is used as the provisional comparison baseline.

---

## 1. Baseline Verification Results

| Check | Command | Outcome | Notes |
|---|---|---|---|
| Architecture boundaries | `bun run arch:check` | **PASS** | 199 files scanned, 0 cycles, 0 boundary violations, 0 unsafe casts |
| Prisma client | `bunx prisma generate` | **PASS** | Prisma Client v6.12.0 generated |
| Next.js route types | `bunx next typegen` | **PASS** | Types generated cleanly |
| TypeScript | `bunx tsc --noEmit` | **PASS** | 0 errors |
| ESLint | `bun run lint` | **PASS** | 0 errors |
| Unit/contract tests | `bun test` | **PASS (101/104)** | 101 pass, 3 skip (disposable DB integration tests), 0 fail, 635 assertions |
| Production build | `bun run build` | **PASS** | 43/43 static pages generated |
| Hallmark `sloplint` | `node .agents/skills/hallmark/scripts/sloplint.mjs src/features/dashboard/components src/app/(workspace)/dashboard/page.tsx --scope app --json` | **0 FAIL / 2 REFLEX** | `render: "off"`; 2 `REFLEX` findings (gate `26b`: missing `:active` / `:disabled` styling in `applications-overview.tsx:1`) |
| Browser screenshots | Isolated local DB (`127.0.0.1:55432`) + Playwright | **BLOCKED** | Local disposable DB on `:55432` not running and `playwright` CLI not installed; prior Phase 11.11 matrix (`56` checks, `0` overflow, `0` serious/critical axe violations) recorded in `docs/production/07-launch-gates.md` |

---

## 2. Dashboard & Navigation Issue Matrix

| ID | Severity | User Impact | Route | Source File / Line | Reproduction | Proposed Phase | Regression Test | Evidence |
|---|---|---|---|---|---|---|---|---|
| **EA-UX-01** | **P0 (Critical)** | Newly published recruitments are buried below older `closing_soon` or `eligible` jobs, or cut off by the 8-row slice | `/dashboard` | `src/app/(workspace)/dashboard/page.tsx:113-136` | Load `/dashboard` when older jobs are `closing_soon` (`weight 0`) and a new recruitment is `open` + `needs_verification` (`weight 11`); new job sorts after older closing-soon jobs and is dropped if >8 items precede it | **12.2.4** | Dedicated New Recruitments fixture (16 Dec notice vs 18 Dec closing-soon) | Confirmed in code (`rankWeight` + `.slice(0, 8)`) |
| **EA-UX-02** | **P0 (Critical)** | Official publication date (`publishedIso`) is mapped in repository but never passed to dashboard `jobs` or rendered | `/dashboard` | `src/server/repositories/recruitment-repository.ts:397`, `src/features/dashboard/types.ts:49-69`, `src/app/(workspace)/dashboard/page.tsx:136-168` | Inspect `RecruitmentJobItem` and `recommended-jobs.tsx`; students cannot tell when a recruitment was published | **12.2.4** | Assert `publishedIso` / publication label rendered on New Recruitments rows | Confirmed in code |
| **EA-UX-03** | **P1 (High)** | Dashboard caps candidate pool to `pageSize: 100` from `MAX_SERVER_EVALUATION_ROWS = 500` ordered by `createdAt desc` before filtering/sorting | `/dashboard` | `src/app/(workspace)/dashboard/page.tsx:59-63`, `src/server/repositories/recruitment-repository.ts:536,660-661` | If >100/500 rows exist or `createdAt` differs from `publishedAtIso`, newly published recruitments can be truncated before ranking | **12.2.4** | >500 unrelated rows fixture with bounded server query | Confirmed in code |
| **EA-UX-04** | **P1 (High)** | `WelcomeBanner`, `UpcomingDeadlinesPanel`, and `EligibilityOverview` precede `RecommendedJobs` in DOM and visual order | `/dashboard` | `src/features/dashboard/components/dashboard-view.tsx:48-69` | Open `/dashboard` at 390px mobile; user must scroll past banner, deadlines, and eligibility analytics before seeing any recruitments | **12.2.4** | DOM/focus order check: New Recruitments is first main section | Confirmed in code |
| **EA-UX-05** | **P1 (High)** | `deadlines` excludes `closed` and `cancelled` but does not explicitly exclude `postponed` or `upcoming` (future-opening) notices | `/dashboard` | `src/app/(workspace)/dashboard/page.tsx:171-181`, `src/server/repositories/recruitment-repository.ts:232-253` | A `postponed` or `upcoming` recruitment with a future `application_close` and `daysRemaining >= 0` passes the filter | **12.2.4** | Postponed/future-opening fixture excluded from Closing Soon | Confirmed in code |
| **EA-UX-06** | **P2 (Medium)** | Dashboard department chips (`ALL`, `GPSC`, `GSSSB`, `GPSSB`, `OTHER`) filter only the already-sliced 8-item `jobs` array | `/dashboard` | `src/features/dashboard/components/recommended-jobs.tsx:41-46,66-82` | Click `GPSSB` when top 8 ranked jobs are GPSC/GSSSB; shows empty state even if open GPSSB jobs exist | **12.2.4** | Remove dashboard department filter clutter; route filtering to `/jobs` | Confirmed in code |
| **EA-UX-07** | **P2 (Medium)** | Home renders 8 separate card panels (`WelcomeBanner`, 7 feature cards) and up to 4 badges per job row | `/dashboard` | `src/features/dashboard/components/dashboard-view.tsx:47-82`, `src/features/dashboard/components/recommended-jobs.tsx:117-125` | Visual density audit against Chronicle-inspired quiet list layout | **12.2.4** | Unslop + Hallmark `sloplint` pass | Confirmed in code |
| **EA-UX-08** | **P2 (Medium)** | `applications-overview.tsx` lacks `:active` / `:disabled` styling on interactive controls (Hallmark gate `26b` REFLEX) | `/dashboard` | `src/features/dashboard/components/applications-overview.tsx:1` | Run `sloplint.mjs --scope app --json` | **12.2.4** | Re-run `sloplint.mjs` after Phase 12.2.4 refactor | Confirmed by `sloplint` |
| **EA-DATA-01** | **P1 (High — Historical Snapshot)** | Live Neon snapshot (17 Dec 2026) reported `28` non-recruitment rows, `14` legacy open rows without deadlines, `3` duplicate `GSSSB` pairs, `0` `VERIFIED` rows | Live DB | `docs/production/06-live-data-verification.md:17-33` | Read-only audit in Phase 12.1 (not re-queried in 12.2.1; requires owner approval for cleanup) | **Owner Gate** | `scripts/audit-production-data.ts` | Historical Phase 12.1 report |

---

## 3. Baseline Skill Findings Summary (Unslop / Astryx / Hairline)

- **Hallmark:** `0 FAIL`, `2 REFLEX` (`applications-overview.tsx` missing `:active`/`:disabled` states), `0 WARN` across 10 dashboard files.
- **Unslop (9-pass baseline):** Spacing and color tokens in `globals.css` are disciplined (Forest & Brass, `4px` scale), but dashboard copy/layout suffers from greeting hero (`WelcomeBanner`), 8 competing cards, and multi-badge row clutter (`department` + `status` + `eligibility` + `adNumber`).
- **Astryx & Hairline UI:** Existing `src/components/ui/*` uses Base UI (`@base-ui/react`) + Tailwind v4. `button.tsx`, `dialog.tsx`, `sheet.tsx`, and `mobile-navigation.tsx` were recently hardened in Phase 11.x; Phase 12.2.2–12.2.8 will re-verify all 7 Hairline checks (`fix-mobile`, `fix-dark-leaks`, `fix-scroll`, `fix-buttons`, `fix-ui-lag`, `fix-3g`, `fix-ai-tells`) on every redesigned surface.
