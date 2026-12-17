# Phase 12.2.1 — Student-First Information Architecture & Data Contract (Proposal)

## 1. Home (`/dashboard`) Reading & DOM Order

### Mobile (Single-Column) & Wide-Screen Focus Order
1. **Compact Header:** Simple search trigger, notifications, language (`EN`/`ગુજરાતી`), theme toggle, and account menu. No oversized `WelcomeBanner` hero.
2. **New Recruitments (First Main Section & DOM Focus):** Newest genuine recruitment notices ordered by official publication date (`publishedAtIso DESC`, null-safe fallback, stable `id ASC` tie-breaker). Each row displays **official publication date** AND **application deadline**, 4–5 concise rows + `View all` (`/jobs`).
3. **Closing Soon:** Independent deadline query for **currently open** applications only (`status === "open" || status === "closing_soon"`), closing within the next **7 days** in IST (`0 <= daysRemaining <= 7`), sorted nearest first (`daysRemaining ASC, id ASC`), 3–4 rows + `View all` (`/jobs?tab=closing_soon`).
4. **Latest Exam Updates:** Admit cards, exam schedules, answer keys, results, and corrigenda — strictly separate from new recruitments; compact date-labelled list.
5. **Upcoming Exams:** Compact chronological agenda; full month/agenda calendar lives at `/exams/calendar`.
6. **Community Study Materials:** Exam-linked recent approved materials and one `Share material` action (no social feed; gated on Phase 12.2.7 storage approval).
7. **Compact Workspace Shortcut (Optional):** Small `My Applications / Saved` link; detailed eligibility analytics and application stats move to `/me/profile` and `/me/applications`.

On wide screens (`lg+`), a 2-column layout may place **New Recruitments** + **Latest Exam Updates** in the primary column and **Closing Soon** + **Upcoming Exams** in a narrower secondary column, provided **New Recruitments** remains first in DOM and visual focus order.

---

## 2. Data Contract for Phase 12.2.4 Implementation

- **Dedicated Bounded Server Queries:** Replace the single `pageSize: 100` / `MAX_SERVER_EVALUATION_ROWS = 500` `createdAt DESC` pool on `/dashboard` with dedicated bounded Prisma queries that filter and order **before** `.take(limit)` with a stable `id ASC` tie-breaker.
- **Publication Date Provenance:**
  - Use official `publishedAtIso` when valid (`YYYY-MM-DD`).
  - If `publishedAtIso` is missing, display a distinct `"Recently added"` / `"તાજેતરમાં ઉમેરાયેલ"` label only if `createdAt` is trustworthy — **never** label ingestion `createdAt` as official publication date.
- **Status & Deadline Rules (IST `Asia/Kolkata`):**
  - **Closing Soon:** Exclude `closed`, `cancelled`, `postponed`, and `upcoming` (future-opening) notices. Require valid `application_close` date with `0 <= daysRemaining <= 7`.
  - **New Recruitments:** Missing deadline must **not** exclude a genuine new notice; display `"Not announced / જાહેર નથી"`. Exclude `cancelled`/`closed` from the active new feed (or distinctly label if owner approves).
  - **Deduplication:** Same recruitment may appear in both **New Recruitments** and **Closing Soon** (different user questions), never duplicated within the same section. Official updates must not masquerade as new recruitments.
  - **Verification Badges:** Never render `"Verified"` without `VERIFIED` state and field evidence. Always provide official source link.

---

## 3. Required Regression Fixtures (for Phase 12.2.4 Tests)

1. **New vs Closing-Soon Ordering:** Current IST date `2026-12-17`. Notice A published `2026-12-16`, closes `2026-12-30`, profile eligibility `unknown`. Notice B published `2026-11-20`, closes `2026-12-18`. Notice A must appear first in **New Recruitments**; Notice B must appear first in **Closing Soon**.
2. **Missing Dates:** Genuine new notice with `publishedAtIso = null` or `application_close = null` renders `"Recently added"` / `"Not announced"` without being dropped.
3. **Duplicate Authority Records:** Same `(authorityId, adNumber)` never duplicates within a section.
4. **Postponed / Cancelled / Future-Opening:** Excluded from **Closing Soon** even if `application_close` is within 7 days.
5. **False New Notice:** Non-recruitment notice (e.g., OPT-OUT, interview schedule) excluded from **New Recruitments**.
6. **>500 Unrelated Records:** Newly published recruitment still surfaces in **New Recruitments** when >500 older/unrelated rows exist in DB.
7. **Identical Timestamp Tie-Breaker:** Deterministic `id ASC` ordering when two notices share the same `publishedAtIso`.

---

## 4. Navigation & Route Retention

- **Desktop Primary:** `Home` (`/dashboard`), `Jobs` (`/jobs`), `Exam Updates` (`/updates`), `Calendar` (`/exams/calendar`), `Study Materials` (`/preparation`).
- **My Account / More:** `My Applications` (`/me/applications`), `Saved` (`/me/saved`), `Documents` (`/me/documents`), `Profile` (`/me/profile`), `Settings` (`/settings`).
- **Admin:** `Data Health` (`/admin/data-health`, role-gated `user.role === "admin"`).
- **Mobile 5-Tab Bar:** `Home`, `Jobs`, `Calendar`, `Study`, `More` (with `Updates` and `/me/*` reachable from `Home` and `More`). All existing URLs and auth/onboarding guards are preserved.
