# 02 — Real Government Notice Benchmark

**Corpus File:** `src/server/validation/real-notice-corpus.json`  
**Test Suite:** `src/server/__tests__/phase12-real-benchmark.test.ts`  
**Sample Size:** `51` real official items retrieved directly from the 5 Priority 1 Gujarat government portals (`OJAS`: 3 available items; `GPSC`: 12; `GPSC_OJAS`: 12; `GSSSB`: 12; `GPSSB`: 12), plus `6` real PDFs hashed (`SHA-256`) via `downloadOfficialPdfSafely`.

> Note: The earlier 50-case `src/server/validation/golden-benchmark.ts` remains retained as a **synthetic regression corpus** and is not counted as real-world evidence.

## 1. Portal Reachability Snapshot (Phase 12 Probe)
| Portal | Status | Discovered | Notes |
|---|---|---|---|
| `OJAS` | **PASS** | 3 | Live listings with `2026-12-28` / `2026-12-30` deadlines |
| `GPSC` | **PASS** | 25 | Live interview/notice listings with PDFs |
| `GPSC_OJAS` | **PASS** | 25 | Live recruitments (`2026-12-17`) + interview/mains updates |
| `GSSSB` | **PASS** | 20 | Gujarati recruitments + deadline-extension/vacancy-increase corrigenda |
| `GPSSB` | **PASS** | 25 | Gujarati document verification, OPT-OUT, answer key, and exam notices |
| `GPRB` / `MUNICIPAL` | **BLOCKED** | 0 | Upstream TLS certificate errors (`certificate has expired` / `unable to verify the first certificate`) |
| `GHC` / `SEB` | **PASS (noisy)** | 20 / 25 | Reachable; `Apply Now` and `Duplicate Marksheet` added to boilerplate filter |
| `GSRTC` | **PASS (empty)** | 0 | 0 active items returned |

## 2. Before vs After Benchmark Results (51 Real Items)
| Metric | Before (Baseline) | After (`adapters.ts` fix) |
|---|---|---|
| Classification Accuracy | `38 / 51` (`74.5%`) | **`51 / 51` (`100%`)** |
| False-Open Recruitments (`falseOpen`) | `13 / 51` (`25.5%`) | **`0 / 51` (`0%`)** |
| Missed Recruitments (`missedRec`) | `0 / 51` | **`0 / 51`** |
| Ad-Number Normalization | `51 / 51` | **`51 / 51` (`100%`)** |
| Cross-Portal Dedup (`OJAS` + `GSSSB`) | — | **PASS** (merges `466/2026-27` recruitment + deadline while keeping `466/2026-27` corrigendum separate) |

## 3. Mismatches Fixed
- **6 `GPSC_OJAS` items:** `Interview Programme`, `Common Interview`, `Date of Mains Examination`, `Download Interview Call Letter` → corrected from `recruitment` to `update`.
- **3 `GSSSB` items:** `અરજી સમયગાળો લંબાવવા` (deadline extension) and `જગ્યામાં વધારો` (vacancy increase) → corrected from `recruitment` to `corrigendum`.
- **4 `GPSSB` items:** `ઓનલાઇન પ્રમાણપત્ર ચકાસણી` (document verification) and `OPT – OUT` → corrected from `recruitment` to `update`.
