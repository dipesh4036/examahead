# Contributing to ExamAhead

## Local Development Setup

1. **Prerequisites:** Bun `>= 1.2.5`, Node.js `>= 20`, and a Neon PostgreSQL database.
2. **Install dependencies:**
   ```bash
   bun install --frozen-lockfile
   ```
3. **Configure environment:**
   Copy `.env.example` to `.env` and fill in `DATABASE_URL`, `DIRECT_URL`, `AUTH_SECRET`, `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`, `GEMINI_API_KEY`, `CRON_SECRET`, and `ADMIN_EMAILS`.
4. **Database setup:**
   ```bash
   bunx prisma generate
   bunx prisma migrate deploy
   ```
5. **Start development server:**
   ```bash
   bun run dev
   ```

## Quality Gates

Run all checks before opening a PR or pushing to `main`:

```bash
bun run arch:check
bunx next typegen
bunx tsc --noEmit
bun run lint
bun test --coverage
bun run build
```

## Adding a New Government Source Adapter

1. Add the portal `SourceCode` to `prisma/schema.prisma` if new and create a migration.
2. Implement `SourceAdapter` in `src/server/sources/adapters.ts` using `fetchWithResilience` (never raw `fetch`).
3. Respect anti-bot challenges (`hasAntiBotChallenge`): never bypass CAPTCHA or login gates.
4. Preserve `null` for missing fields and use `normalizeGujaratiText` for Gujarati numerals/Unicode.
5. Add fixture unit tests in `src/server/__tests__/`.

## Troubleshooting Ingestion

- **Skipped Overlap (`skippedOverlap: true`):** Another worker holds `IngestionLock` (`expiresAt > NOW()`). Wait for lease expiry (5 min TTL) or inspect `IngestionLock` in Neon.
- **Quota Exhausted:** Check `ApiRateLimitBucket` (`gemini-daily:*`) for free-tier daily usage (`200` requests/day cap).
- **Pending Retries:** Inspect `ExtractionJob` where `status = 'failed'` and `nextRetryAt IS NOT NULL`.
