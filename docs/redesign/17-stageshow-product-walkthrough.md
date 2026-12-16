# ExamAhead — Phase 11.12: Stageshow Product Walkthrough

**Baseline Commit:** `192bebdf2cee20c3288f46ccb1d3855149365db0` (`main`, CI run `49861766033` `success`)  
**Design System:** Modern Academic Workbench — Forest & Brass (`DESIGN.md`, `PRODUCT.md`, `ARCHITECTURE.md`)  
**Scope:** Isolated local product walkthrough showcase under `showcase/examahead/` (zero production app route, auth, API, DAL, database, or dependency changes).  
**Launch Recommendation:** **CONDITIONAL GO** (redesign & showcase complete; owner interactive Google OAuth, 5-step onboarding, two-account isolation, and physical VoiceOver/TalkBack spot-checks remain open pre-launch gates).

---

## 1. Delivered Scenes & Placement

All showcase source files, copied Stageshow kit (`MIT`, `LICENSE` + `NOTICE.md` preserved), local preview server, and rehearsal notes live in `showcase/examahead/`:

1. **Scene A — Discover and Track (`showcase/examahead/scenes/DiscoverAndTrack.tsx`)**
   - **Size:** `1000 × 520` wide, `358 × 320` compact (`390px` mobile).
   - **Gold adaptation:** `static-card` + `hero-demo` (top-left pinned `Window` with bottom bleed, right-straddling detail satellite over quiet margin, `Bar` filler rows).
   - **Story beats (~8.5s loop):** `Discover Jobs` -> click `Details` on `GPSC Class 1–2 Prelims (Demo)` -> detail card opens showing `Official source`, `Last date: 28 Jan 2027`, and `Eligibility: Needs verification` -> click `Save job` -> transitions to `Saved` and increments `Saved: 2 -> 3` -> holds payoff -> reverse-stagger reset.
2. **Scene B — Never Miss a Deadline (`showcase/examahead/scenes/CalendarDeadlines.tsx`)**
   - **Size:** `720 × 340` wide, `358 × 300` compact.
   - **Gold adaptation:** `calendar` + `panel-annotation` (`Month`/`Agenda` `Segmented` control + 3-row priority deadlines + read-only official event detail; no drag-to-reschedule).
3. **Scene C — Personal Application Tracker (`showcase/examahead/scenes/ApplicationTracker.tsx`)**
   - **Size:** `720 × 340` wide, `358 × 300` compact.
   - **Gold adaptation:** `table-edit` + `choreography` (`My Applications` row -> stage selector `Menu` -> `Admit Card Ready` from `src/config/applications.ts` + explicit `Personal status — not official result` notice).

### One-Command Local Preview
```bash
bun run showcase/examahead/preview-server.ts
```
Open `http://127.0.0.1:4173` (or `?capture=discover`, `?capture=calendar`, `?capture=tracker` for frameless stage capture).

---

## 2. Skill-by-Skill Evidence Matrix

| Skill | Version / Commit | Evidence & Applied Actions |
|---|---|---|
| **Stageshow** | `v1.1.1` (`299140fafd08df55a9c234e610c3f64af3f45531`) | Read `SKILL.md`, `framing.md`, `craft.md`, `motion.md`, `looks.md`, `rehearse.md`, `verify.md`, `review.md`, `examples/static-card`, `examples/hero-demo`; copied `kit/`, `LICENSE`, `NOTICE.md`; ran `film.mjs --gate` & `layout.mjs --strict`; documented `showcase/examahead/REHEARSAL.md`. |
| **Hallmark** | `04977e15f3dfd6ee4b74c887dac3eb52665d6c92` | App-scope craft, Forest & Brass semantic tokens, `:focus-visible` on viewer controls, no decorative glows or AI clutter. |
| **Astryx** | `983fec7c908aaf12a34b1d24b27ef4942bdfeb17` | Accessible `aria-pressed` scene tabs, `aria-label` landmarks, keyboard-operable host controls; zero `@astryxdesign` runtime install. |
| **Hairline UI** | 7 pinned `fix-*` skills (verified hashes in `docs/redesign/design-skill-workflow.md`) | Applied `min-h-dvh` (`fix-mobile`), dark mode token parity (`fix-dark-leaks`), `overflow: hidden` stage clipping (`fix-scroll`), `cursor: pointer` + `focus-visible` (`fix-buttons`), `will-change: transform` without `transition: all` (`fix-ui-lag`), reduced-motion static posters (`fix-3g`), zero AI tells (`fix-ai-tells`). |
| **21st** | `b4a32b12f7ed89c510b64e2eb67ada97ce0d2b83` | Reference review for compact scene switcher & feature-card framing; zero hosted generation or registry sync. |
| **Unslop** | `896748a3220f50b64e2eb67ada9abba9e9b4f3` | 9-pass refinement: aligned reading edges, restrained `Bar` filler, removed empty gray strips, honest demo copy. |
| **Impeccable** | `9196bd73e0dd7c6b949ace432922ed1fbc1236e8` | Visual inspection of rendered PNGs (`discover-poster-wide`, `discover-poster-dark`, `calendar-poster-wide`, `tracker-poster-wide`), catching and fixing missing `Button.css` import and dark-mode contrast before final capture. (`context` CLI not invoked; manual visual inspection applied.) |

---

## 3. Posters, Contact Sheets & Media Availability

- **Rendered Posters & Contact Sheets (`docs/redesign/screenshots/phase-11.12/`):**
  - `discover-poster-wide.png`, `discover-poster-compact.png`, `discover-poster-dark.png`
  - `discover-loop-wide.png`, `discover-loop-compact.png`, `discover-states-wide.png`
  - `calendar-poster-wide.png`, `calendar-poster-compact.png`, `calendar-loop-wide.png`
  - `tracker-poster-wide.png`, `tracker-poster-compact.png`, `tracker-loop-wide.png`
  - `host-viewer-390.png`
- **Video / GIF Export (`MP4`/`WebM`/`GIF`):** **BLOCKED** — `ffmpeg` / `ffprobe` are not installed in the local environment; reproducible playable React/CSS source, PNG posters, and contact sheets are delivered instead.

---

## 4. Phase 11.11 Audit Corrections & Performance Notes

- **Audit Report Correction:** In `docs/redesign/16-final-design-quality-audit.md`, an earlier opening summary line noted post-edit Neon DB verification as pending; the post-edit `bun test` (`96 pass, 0 fail`) and `node scripts/audit-phase-11-11.mjs` (`60/60` checks, `0` axe violations, `0` overflow, `0` console errors) both succeeded once Neon DNS recovered (`192bebdf2cee20c3288f46ccb1d3855149365db0`).
- **Performance Limitations:** Latest recorded local lab LCP in `docs/redesign/phase-11.11-matrix.json` ranges up to `5268ms` on the populated `/dashboard` sample (`CLS 0.012`), while `/me/applications` measured `1992ms` (`CLS 0`). These are local headless lab measurements, not p75 real-user Core Web Vitals; `INP` remains `null` on non-interactive route loads. Pre-launch multi-run warm/cold profiling of `/dashboard` remains a recommended follow-up.

---

## 5. Verification Matrix (PASS / FAIL / BLOCKED)

| Gate | Status | Notes |
|---|---|---|
| `bun run arch:check` | **PASS** | 197 files scanned, 0 cycles, 0 boundary violations, 0 unsafe casts |
| `bunx prisma generate && bunx next typegen && bunx tsc --noEmit` | **PASS** | 0 TypeScript errors |
| `bun run lint` | **PASS** | 0 ESLint errors |
| `bun test` | **CONDITIONAL (local Neon unreachable)** | `95 pass, 1 fail` (`564` assertions across `19` files): `phase10-3` Neon DB lease test failed (`Can't reach database server` locally; verified in isolated CI Postgres container) |
| `bun run build` | **PASS** | 43/43 routes built; showcase excluded from Next.js routes |
| Stageshow `--still --gate` (all 3 scenes, wide/compact/dark) | **PASS** | `rehearsal passed` (0 findings) |
| Stageshow animated loop `--gate` (`discover`, `calendar`, `tracker`) | **PASS (with rAF sampling gap notice)** | All gates printed `rehearsal passed`; headless Chrome logged >27ms rAF sampling gaps (`film: inconclusive` exit 2) |
| Stageshow `layout.mjs --strict` (`390px` host viewer) | **PASS** | `layout: no-issues-detected` (7 controls, 6 padded containers) |
| MP4/WebM/GIF Export (`ffmpeg`) | **BLOCKED** | `ffmpeg` not installed locally |
| Gujarati Showcase Poster | **NOT CHECKED** | English primary delivered; Gujarati poster deferred |
| Owner Google OAuth, 5-step Onboarding, Two-Account Isolation & VoiceOver/TalkBack | **BLOCKED (Owner Gate)** | Requires interactive owner credentials & physical mobile devices |
