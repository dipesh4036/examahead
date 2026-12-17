# 06 — Live Data Verification & Holdout Benchmark

**Audited At:** `2026-12-17T15:38:11.233Z` (`17 Dec 2026 at 9:08:11 PM IST`)  
**Audit Command:** `bun run scripts/audit-production-data.ts` (read-only transaction, `ReadCommitted`)  
**Schema Status:** `4/4` Prisma migrations applied (`Database schema is up to date!`), `PRISMA_SELECT_1: OK`

---

## 1. Live Neon Source & Queue Health
- **Priority 1 Portals (`OJAS`, `GPSC`, `GPSC_OJAS`, `GSSSB`, `GPSSB`):** All 5 `lastStatus: "succeeded"` on `2026-12-16T16:38–16:39Z` (`consecutiveFailures: 0`).
- **Priority 2 Portals:** `GHC`, `SEB`, `GSRTC` `succeeded` (`consecutiveFailures: 0`); `GPRB` (`consecutiveFailures: 2`) and `MUNICIPAL` (`consecutiveFailures: 1`) failed due to upstream TLS certificate errors (TLS validation intentionally preserved).
- **Ingestion Locks:** `0` active locks (`locks: []`).
- **Extraction Queue:** `completed: 4`, `failed: 7`, `exhaustedJobsCount: 0`, oldest pending/failed job created `2026-12-16T16:21:16.911Z`.

---

## 2. Live Production Table Counts & Anomalies (Read-Only)
| Metric | Live Neon Count | Notes |
|---|---|---|
| `Recruitment` total | `77` | `PENDING: 72`, `NEEDS_REVIEW: 5`, `VERIFIED: 0` |
| `RecruitmentUpdate` total | `70` | `60` unlinked (`recruitmentId: null`) |
| `Exam` / `Syllabus` / `QuestionPaper` / `CalendarEvent` | `4` / `0` / `4` / `14` | — |
| Non-recruitment notices in `Recruitment` | `28` | Interview programmes, OPT-OUT, document verification, NMMS/GCC notices (filtered on `/jobs` at read time) |
| Legacy `open` rows missing `application_close` | `14` | `cmxg...` legacy IDs; require owner approval before remediation |
| Duplicate `(authority, adNumber)` groups | `3` | `GSSSB::471/2026-27`, `GSSSB::470/2026-27`, `GSSSB::472/2026-27` (each pairs 1 legacy `cmxgfh...` + 1 `cmxni1...`) |
| Rows missing `RecruitmentDocument` | `39` | — |
| `VERIFIED` without evidence / with open issues | `0` / `0` | — |

**Proposed Safe Remediation (Requires Owner Approval — Not Executed):**
1. Reclassify/archive the `28` non-recruitment `Recruitment` rows into `RecruitmentUpdate` / `ARCHIVED`.
2. Merge the `3` duplicate `GSSSB` pairs while preserving any foreign keys (`UserApplication`, `SavedResource`).
3. Mark the `14` legacy `open` rows without deadlines as `NEEDS_REVIEW` / `unknown` deadline until corroborated.

---

## 3. Unseen 20-Item Stratified Holdout Benchmark
Tested `20` live official items NOT present in `src/server/validation/real-notice-corpus.json` (`GPSC`: 5, `GPSC_OJAS`: 5, `GSSSB`: 5, `GPSSB`: 5; `OJAS` had 0 unseen items beyond the 3 already in the 51-item corpus):
- **Pre-fix Holdout Score:** `15 / 20` (`75.0%`), `5` false-opens (`Final Stage`, `Final Result of Advt. No.`, `(Addl. Docu. Veri. List)` overridden by `GSSSB` `examtype === "Direct Recruitment"`).
- **Post-fix Holdout Score (`adapters.ts`):** **`20 / 20` (`100%`)** (`4` genuine recruitments, `16` updates, `0` false-opens, `0` missed recruitments).
- **51-Item Real Corpus (`phase12-real-benchmark.test.ts`):** **`51 / 51` (`100%`)** classification & ad-number normalization.
- **Limitation:** Classification accuracy on listings is `100%` across the 51-item corpus + 20-item holdout; full PDF critical-field extraction accuracy on uncached/scanned PDFs remains bounded by Gemini free-tier quota and human review (`VERIFIED: 0` in live DB).
