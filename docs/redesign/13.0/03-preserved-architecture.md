# Phase 13.0 — Preserved Architecture & Protected Logic

All protected backend, data, security, and routing layers remain untouched:
- `src/server/**`: scrapers, Gemini extractor, cross-check validation, ingestion pipeline, PostgreSQL `IngestionLock`, all repositories (`recruitment-repository.ts`, `dashboard-repository.ts`, `materials-repository.ts`), Backblaze B2 adapter, ClamAV scanner, completion evidence, and cleanup worker.
- `prisma/schema.prisma` & `prisma/migrations/**`: zero destructive migrations or DB resets.
- `src/app/api/**`: all auth, onboarding, profile, workspace, admin, cron (`sync-sources`, `cleanup-materials`), and materials routes preserved.
- `src/features/dashboard/context/**`, `src/features/eligibility/**`, `src/features/materials/**`, `src/config/navigation.ts`, `src/lib/**` (auth, DAL, DB, env, rate-limit, security): preserved intact.
