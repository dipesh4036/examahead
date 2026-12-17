# Phase 12.2.5 — Shared Feed & Query Contract

- **Canonical IST & Date Parsing:** `parseStrictIsoDay` validates calendar rollover (`2026-02-29` rejected, `2024-02-29` accepted) and converts timezone-qualified timestamps to `Asia/Kolkata` IST day.
- **Publication vs Discovery Precedence:** Official `publishedAtIso` (`"Published / પ્રકાશિત"`) and `createdAt` (`"Found on ExamAhead / ExamAhead પર ઉમેરાયું"`) are sorted together by effective known `isoDay DESC` (official beats discovered on equal day), `instantMs DESC`, `id ASC`; unknown dates last. `NEW` badge is strictly reserved for valid non-future official publications within the last 7 IST days.
- **Closing Soon Window (Shared Home & Jobs):** Open applications (`notIn: ["closed", "cancelled", "postponed", "upcoming"]`) with valid `application_close` in `[todayIstIso, today + 7d]`, ordered earliest first (`dateIso ASC`).
- **Database Completeness:** Split indexed queries (`publishedAtIso != null` + `publishedAtIso == null`) and indexed `importantDate` query avoid >200/100 candidate truncation, verified against 210+ seeded rows in isolated PostgreSQL 18.
