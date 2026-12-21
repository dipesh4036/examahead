# Phase 13.4 — Performance & Security

- **Server-First:** Initial list + first selected detail rendered on the server (`dashboard/page.tsx`, `jobs/page.tsx`).
- **On-Demand Details & Stale-Request Protection:** Detail panel fetches `/api/dashboard/recruitments/[slug]` on selection with `AbortController` canceling prior in-flight requests; `250ms` search debounce + `AbortController` on list requests.
- **No Unbounded Queries:** `queryDashboardRecruitments` uses bounded `take` (`limit <= 50`, `batchSize = 50, maxPages = 12`).
- **Security:** `requireOnboardedUser("/dashboard")` preserved; `Saved` tab and `/api/workspace/bookmarks` scoped to authenticated `userId` with optimistic rollback and duplicate-request guard; external URLs validated for `http:` / `https:` only; rate limiting preserved on new `/api/dashboard/*` routes; `MATERIALS_ENABLED` remains off.
