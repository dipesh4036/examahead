# Phase 12.2.4 — Home Feed Contract & Query Strategy

## 1. Publication & Date Semantics (`src/features/dashboard/utils/home-feed.ts`)

- **Strict Calendar & IST Validation (`parseStrictIsoDay`):** Rejects impossible dates (e.g. `2026-02-29`) and normalizes ISO timestamps to `Asia/Kolkata` IST day.
- **Honest Provenance (`resolvePublicationInfo`):**
  - Valid `publishedAtIso` → `kind: "official"`, `"Published / પ્રકાશિત"`, `NEW` badge only if within last 7 IST calendar days (`0 <= diff < 7`, non-future).
  - Missing `publishedAtIso` with `createdAt` → `kind: "discovered"`, `"Found on ExamAhead / ExamAhead પર ઉમેરાયું"`, `isNew: false` (never labels `createdAt` as official publication).
  - Both missing → `kind: "unknown"`, `"Publication date not available / પ્રકાશન તારીખ ઉપલબ્ધ નથી"`.
- **Deterministic Ordering (`rankNewRecruitments`):** `official > discovered > unknown`, then `isoDay DESC`, `instantMs DESC`, `id ASC`; excludes `closed`, `cancelled`, `postponed`, expired deadlines, and non-recruitment titles; deduplicates by `(authorityShort, adNumber)`.

## 2. Independent Bounded Server Queries (`src/server/repositories/dashboard-repository.ts`)

1. **`newRecruitments`:** Non-closed/non-cancelled/non-postponed genuine recruitments ordered by `publishedAtIso DESC NULLS LAST, createdAt DESC, id ASC` (`take: 200` card-only fields), ranked and sliced to `5`.
2. **`closingSoon`:** Indexed `importantDates` filter (`kind = "application_close"`, `todayIstIso <= dateIso <= today + 7d`) excluding `closed`, `cancelled`, `postponed`, `upcoming`, ordered nearest first (`take: 3`).
3. **`latestUpdates`:** `RecruitmentUpdate` excluding `category = "new-recruitment"`, ordered `publishedAt DESC, id ASC` (`take: 5`).
4. **`upcomingExams`:** `CalendarEvent` (`dateIso >= todayIstIso`, `status in ["confirmed", "tentative"]`, `eventType in ["exam", "admit_card"]`, `take: 3`).
5. **Failure Isolation:** `Promise.allSettled` ensures a secondary feed failure returns `{ status: "error" }` for that section without crashing Home.
