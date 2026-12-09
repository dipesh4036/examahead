# 21 — Authentication & Database Setup

## Stack & Prerelease Note
- **Auth.js / NextAuth:** `next-auth@5.0.0-beta.32` (prerelease v5 supporting Next.js 16 & React 19).
- **Adapter & ORM:** `@auth/prisma-adapter@2.11.3`, `prisma@6.19.3`, `@prisma/client@6.19.3`.
- **Database:** Neon PostgreSQL (`DATABASE_URL` pooled, `DIRECT_URL` direct).
- **Provider:** Google OAuth 2.0 (passwordless; no paid OTP or password auth).

## Files
- `prisma/schema.prisma` & `prisma/migrations/0001_phase8_auth_and_profiles/migration.sql`
- `src/lib/db.ts` — Singleton PrismaClient.
- `src/lib/env.ts` — Server environment variable validation (`DATABASE_URL`, `AUTH_SECRET`, `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`).
- `src/lib/security.ts` — `sanitizeCallbackUrl` preventing open redirects.
- `src/auth.ts` & `src/app/api/auth/[...nextauth]/route.ts` — Auth.js handlers and database session callbacks.
- `src/lib/dal.ts` — Centralized Data Access Layer (`getOptionalSessionUser`, `requireAuthenticatedUser`, `requireOnboardedUser`, `getCurrentCandidateProfile`, `upsertCandidateProfileForUser`).
- `src/app/(auth)/login/page.tsx` & `src/app/(auth)/auth/error/page.tsx` — Forest & Brass Google Sign-In and error recovery UI.

## Manual Setup Instructions
1. **Neon PostgreSQL:** Create a free-tier Neon project and copy the pooled `DATABASE_URL` and direct `DIRECT_URL` into `.env.local` (see `.env.example`).
2. **Prisma Migrations:** Run `bunx prisma migrate deploy` (or `bunx prisma db push` for dev) once `DATABASE_URL` and `DIRECT_URL` are set.
3. **Google Cloud OAuth:**
   - Create an OAuth 2.0 Client ID (Web application) in Google Cloud Console.
   - Add Authorized redirect URIs:
     - Local: `http://localhost:3000/api/auth/callback/google`
     - Production: `https://<your-domain>/api/auth/callback/google`
   - Copy `AUTH_GOOGLE_ID` and `AUTH_GOOGLE_SECRET` into `.env.local`.
4. **Auth Secret & Vercel:** Generate `AUTH_SECRET` via `openssl rand -base64 32` and add all variables from `.env.example` to Vercel Project Settings -> Environment Variables.
