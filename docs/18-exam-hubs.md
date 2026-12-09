# 18 — Centralized Exam Hubs (`/exams` & `/exams/[slug]`)

## Routes
- `/exams` (`ExamsDirectoryView`) — Directory of Gujarat government examinations with `Track Exam` toggles and links to `/exams/[slug]` and `/exams/calendar`.
- `/exams/[slug]` (`ExamHubView`) — Centralized hub combining overview, linked recruitment (`/jobs/[slug]`), eligibility, important dates, examination pattern, syllabus link (`/preparation/syllabus/[slug]`), previous papers, verified/unavailable historical cut-offs (`HistoricalCutoffRecord`), official updates, and `RecruitmentTimeline`.

## Constraints & Integrity
- `HistoricalCutoffRecord` preserves `null` for unavailable marks and explicitly displays `Unavailable` when `verified: false`.
- `Track Exam` state (`trackedExamIds`) is synchronized across Dashboard, Calendar, Updates, Preparation, and Exam Hubs via `DashboardContext`.
