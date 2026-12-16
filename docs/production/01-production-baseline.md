# 01 — Production Baseline & Risk Inventory

**Baseline Commit:** `3b6f5e809d81b37ecb01bff6a37e2fca31c40185` (`main`, following Phase 11.12 `23fbdea`)  
**Budget:** ₹0/month (Vercel Hobby, Neon Free Tier, Google OAuth, Gemini Free Tier)  

## 1. Environment Variable Presence (Values Redacted)
| Variable | Present Locally | Purpose |
|---|---|---|
| `DATABASE_URL` | Yes | Neon pooled PostgreSQL connection |
| `DIRECT_URL` | Yes | Neon direct migration connection |
| `AUTH_SECRET` | Yes | Auth.js session signing |
| `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET` | Yes | Google OAuth provider |
| `GEMINI_API_KEY` | Yes | Gemini PDF extraction |
| `CRON_SECRET` | Yes | Bearer auth for `/api/cron/sync-sources` |
| `ADMIN_EMAILS` | Yes | Admin allowlist |
| `AUTH_TRUST_HOST` / `AUTH_URL` | No (`false` locally) | Set on Vercel deployment as needed |

## 2. Connectivity & Baseline Gates
- **Local Neon PostgreSQL (`ep-polished-feather-biepbb64-pooler.c-5.ap-southeast-1.aws.neon.tech:5432`):** **BLOCKED** (`P1001: Can't reach database server` locally during Phase 12 checks). Live production DB row counts, queue backlog age, and live migration status against Neon are therefore **BLOCKED** locally and must be checked when Neon is reachable or via Vercel/Neon Console.
- **Disposable Local PostgreSQL 18 (`127.0.0.1:55432`):** **PASS** — all 4 Prisma migrations (`0001`–`0004`) applied cleanly and `104/104` tests passed.
- **Dependency Audit:** `bun pm audit` is unsupported in Bun `v1.2.5`; dependency vulnerability checks run in GitHub Actions CI.

## 3. Initial Risk Inventory
1. **Real-portal classification false-opens (`HIGH` — FIXED):** `74.5%` baseline accuracy (`13` false-open recruitments out of `51` real items). Fixed in `src/server/sources/adapters.ts`.
2. **Deferred PDF queue starvation & missing publish (`HIGH` — FIXED):** `processPendingExtractionQueue` did not publish extracted fields to `Recruitment`, and `runIngestionBatch` dropped PDFs beyond `maxPdfs`. Fixed in `src/server/ingestion/pipeline.ts`.
3. **`VERIFIED` field overwrite (`HIGH` — FIXED):** Re-extraction overwrote `Vacancy`/`Salary`/`EligibilityRule` even when `verificationState === "VERIFIED"`. Fixed with `_candidateExtraction` + `postExtractionConflict`.
4. **Cron always returned `ok: true` (`MEDIUM` — FIXED):** Fixed in `src/app/api/cron/sync-sources/route.ts`.
5. **Owner manual gates (`BLOCKED`):** Live Neon DB audit, real Google OAuth + 5-step onboarding + 2-account isolation on localhost/Vercel, and physical VoiceOver/TalkBack spot-check.
