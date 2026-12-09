# 23 — Production Database Architecture

## Schema & Migrations
- `prisma/schema.prisma` extends Phase 08 auth/profile models with normalized tables for:
  - **Recruitment:** `RecruitingAuthority`, `Recruitment` (unique `[authorityId, adNumber]`), `EligibilityRule`, `Vacancy`, `Salary`, `ApplicationFee`, `ImportantDate`, `RecruitmentDocument`, `RecruitmentUpdate`.
  - **Examinations:** `Exam`, `ExamStage`, `CalendarEvent`, `Syllabus`, `Subject`, `Topic`, `QuestionPaper`, `AnswerKey`, `Result`, `HistoricalCutoff`.
  - **Personal Workspace:** `UserApplication` (unique `[userId, recruitmentId]`), `ApplicationHistory`, `SavedResource`, `TrackedExam`, `UserNotification`, `NotificationPreference`, `TopicProgress`, `DocumentChecklist`.
  - **Data Infrastructure:** `DataSource`, `ScrapeRun`, `SourceDocument` (unique `sha256`), `ExtractionJob`, `VerificationIssue`.
- SQL migration generated at `prisma/migrations/0002_phase9_production_backend/migration.sql`.
