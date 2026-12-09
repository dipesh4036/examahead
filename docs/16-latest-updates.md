# 16 — Latest Updates (`/updates`, Category Routes & `/updates/[slug]`)

## Routes
- `/updates` — Centralized feed (`UpdatesFeedView`).
- Category routes sharing `UpdatesFeedView`: `/updates/new-recruitment`, `/updates/admit-cards`, `/updates/results`, `/updates/answer-keys`, `/updates/corrigendum`, `/updates/exam-schedule`, `/updates/document-verification`.
- `/updates/[slug]` — Statically generated update details (`UpdateDetailsView`) with `notFound()` fallback.

## Features
- Search, authority filter, sorting (`latest`, `oldest`, `unread`), personalized `Only my tracked exams` filter, and pagination.
- Persistent `readUpdateIds` and `bookmarkedUpdateIds` in `DashboardContext`.
- Corrigendum notices display an Original vs. Revised table only when `corrigendumChanges` is present.
- Linked recruitment deadlines and official PDF/source links.
