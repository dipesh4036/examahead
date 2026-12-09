-- CreateEnum
CREATE TYPE "RecordVerificationState" AS ENUM ('PENDING', 'VERIFIED', 'NEEDS_REVIEW', 'FAILED', 'ARCHIVED');

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "role" TEXT NOT NULL DEFAULT 'user';

-- CreateTable
CREATE TABLE "RecruitingAuthority" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "nameGu" TEXT,
    "portalUrl" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RecruitingAuthority_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Recruitment" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "authorityId" TEXT NOT NULL,
    "adNumber" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "titleGu" TEXT,
    "department" TEXT NOT NULL,
    "departmentGu" TEXT,
    "jobClass" INTEGER NOT NULL DEFAULT 3,
    "employmentType" TEXT NOT NULL DEFAULT 'permanent',
    "status" TEXT NOT NULL DEFAULT 'open',
    "verificationState" "RecordVerificationState" NOT NULL DEFAULT 'PENDING',
    "sourceUrl" TEXT NOT NULL,
    "pdfPageEvidence" TEXT,
    "description" TEXT,
    "lastSyncedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Recruitment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EligibilityRule" (
    "id" TEXT NOT NULL,
    "recruitmentId" TEXT NOT NULL,
    "cutoffDateIso" TEXT,
    "minAge" INTEGER,
    "maxAgeGeneral" INTEGER,
    "reservedRelaxation" INTEGER NOT NULL DEFAULT 5,
    "educationSummary" TEXT NOT NULL,
    "requiredLevel" TEXT,
    "requiredSpecializations" TEXT[],
    "minExperienceYears" INTEGER,
    "domicileRequired" BOOLEAN NOT NULL DEFAULT true,
    "requiredCertifications" TEXT[],
    "computerLanguageReq" TEXT,
    "physicalMedicalReq" TEXT,

    CONSTRAINT "EligibilityRule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Vacancy" (
    "id" TEXT NOT NULL,
    "recruitmentId" TEXT NOT NULL,
    "total" INTEGER NOT NULL,
    "general" INTEGER,
    "ews" INTEGER,
    "sebc" INTEGER,
    "sc" INTEGER,
    "st" INTEGER,
    "womenNote" TEXT,
    "pwdNote" TEXT,
    "exServicemenNote" TEXT,

    CONSTRAINT "Vacancy_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Salary" (
    "id" TEXT NOT NULL,
    "recruitmentId" TEXT NOT NULL,
    "displayLabel" TEXT NOT NULL,
    "monthlyMin" INTEGER,
    "fixedPayPeriod" TEXT,
    "regularPayScale" TEXT,

    CONSTRAINT "Salary_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ApplicationFee" (
    "id" TEXT NOT NULL,
    "recruitmentId" TEXT NOT NULL,
    "generalFee" TEXT NOT NULL,
    "reservedFee" TEXT,
    "refundPolicy" TEXT,

    CONSTRAINT "ApplicationFee_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ImportantDate" (
    "id" TEXT NOT NULL,
    "recruitmentId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "dateLabel" TEXT,
    "dateIso" TEXT,
    "certainty" TEXT NOT NULL DEFAULT 'unannounced',

    CONSTRAINT "ImportantDate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RecruitmentDocument" (
    "id" TEXT NOT NULL,
    "recruitmentId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "publishedDate" TEXT,
    "pageRef" TEXT,
    "verificationState" "RecordVerificationState" NOT NULL DEFAULT 'PENDING',

    CONSTRAINT "RecruitmentDocument_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RecruitmentUpdate" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "recruitmentId" TEXT,
    "authorityId" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "titleGu" TEXT,
    "shortDescription" TEXT NOT NULL,
    "fullDetails" TEXT,
    "publishedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "officialPdfUrl" TEXT NOT NULL,
    "sourceUrl" TEXT NOT NULL,
    "verificationState" "RecordVerificationState" NOT NULL DEFAULT 'PENDING',
    "corrigendumDiffJson" JSONB,

    CONSTRAINT "RecruitmentUpdate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Exam" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "authorityId" TEXT NOT NULL,
    "recruitmentId" TEXT,
    "title" TEXT NOT NULL,
    "titleGu" TEXT,
    "overview" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Exam_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ExamStage" (
    "id" TEXT NOT NULL,
    "examId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "totalMarks" INTEGER,
    "duration" TEXT,
    "negativeMarking" TEXT,

    CONSTRAINT "ExamStage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CalendarEvent" (
    "id" TEXT NOT NULL,
    "examId" TEXT,
    "recruitmentId" TEXT,
    "title" TEXT NOT NULL,
    "titleGu" TEXT,
    "dateIso" TEXT NOT NULL,
    "startTimeIst" TEXT,
    "endTimeIst" TEXT,
    "eventType" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'confirmed',
    "officialUrl" TEXT NOT NULL,
    "verificationState" "RecordVerificationState" NOT NULL DEFAULT 'PENDING',

    CONSTRAINT "CalendarEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Syllabus" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "examId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "officialPdfUrl" TEXT NOT NULL,
    "lastUpdatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "verificationState" "RecordVerificationState" NOT NULL DEFAULT 'PENDING',

    CONSTRAINT "Syllabus_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Subject" (
    "id" TEXT NOT NULL,
    "syllabusId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "marksWeight" INTEGER,

    CONSTRAINT "Subject_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Topic" (
    "id" TEXT NOT NULL,
    "subjectId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "titleGu" TEXT,

    CONSTRAINT "Topic_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "QuestionPaper" (
    "id" TEXT NOT NULL,
    "examId" TEXT NOT NULL,
    "year" INTEGER NOT NULL,
    "stage" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "officialPaperUrl" TEXT NOT NULL,
    "answerKeyUrl" TEXT,
    "verificationState" "RecordVerificationState" NOT NULL DEFAULT 'PENDING',

    CONSTRAINT "QuestionPaper_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AnswerKey" (
    "id" TEXT NOT NULL,
    "examId" TEXT,
    "recruitmentId" TEXT,
    "title" TEXT NOT NULL,
    "publishedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "officialUrl" TEXT NOT NULL,
    "verificationState" "RecordVerificationState" NOT NULL DEFAULT 'PENDING',

    CONSTRAINT "AnswerKey_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Result" (
    "id" TEXT NOT NULL,
    "examId" TEXT,
    "recruitmentId" TEXT,
    "title" TEXT NOT NULL,
    "publishedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "officialUrl" TEXT NOT NULL,
    "verificationState" "RecordVerificationState" NOT NULL DEFAULT 'PENDING',

    CONSTRAINT "Result_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HistoricalCutoff" (
    "id" TEXT NOT NULL,
    "examId" TEXT NOT NULL,
    "year" INTEGER NOT NULL,
    "stage" TEXT NOT NULL,
    "generalMarks" DOUBLE PRECISION,
    "ewsMarks" DOUBLE PRECISION,
    "sebcMarks" DOUBLE PRECISION,
    "scMarks" DOUBLE PRECISION,
    "stMarks" DOUBLE PRECISION,
    "totalMarks" INTEGER,
    "verified" BOOLEAN NOT NULL DEFAULT false,
    "sourceNote" TEXT NOT NULL,

    CONSTRAINT "HistoricalCutoff_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserApplication" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "recruitmentId" TEXT NOT NULL,
    "stage" TEXT NOT NULL DEFAULT 'interested',
    "appliedDateIso" TEXT,
    "notes" TEXT NOT NULL DEFAULT '',
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserApplication_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ApplicationHistory" (
    "id" TEXT NOT NULL,
    "applicationId" TEXT NOT NULL,
    "stage" TEXT NOT NULL,
    "dateIso" TEXT NOT NULL,
    "note" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ApplicationHistory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SavedResource" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "resourceType" TEXT NOT NULL,
    "resourceId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SavedResource_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TrackedExam" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "recruitmentId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TrackedExam_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserNotification" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "titleGu" TEXT,
    "recruitmentSlug" TEXT,
    "unread" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UserNotification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "NotificationPreference" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "appDeadlines" BOOLEAN NOT NULL DEFAULT true,
    "feeDeadlines" BOOLEAN NOT NULL DEFAULT true,
    "admitCards" BOOLEAN NOT NULL DEFAULT true,
    "results" BOOLEAN NOT NULL DEFAULT true,
    "corrigenda" BOOLEAN NOT NULL DEFAULT true,
    "examSchedules" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "NotificationPreference_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TopicProgress" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "topicId" TEXT NOT NULL,
    "completed" BOOLEAN NOT NULL DEFAULT false,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TopicProgress_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DocumentChecklist" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'missing',
    "expiryDateIso" TEXT,
    "note" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DocumentChecklist_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DataSource" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "priority" INTEGER NOT NULL DEFAULT 1,
    "baseUrl" TEXT NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "lastSuccessAt" TIMESTAMP(3),
    "lastStatus" TEXT NOT NULL DEFAULT 'idle',
    "consecutiveFailures" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "DataSource_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ScrapeRun" (
    "id" TEXT NOT NULL,
    "sourceId" TEXT NOT NULL,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finishedAt" TIMESTAMP(3),
    "status" TEXT NOT NULL DEFAULT 'running',
    "recordsDiscovered" INTEGER NOT NULL DEFAULT 0,
    "recordsPublished" INTEGER NOT NULL DEFAULT 0,
    "errorSummary" TEXT,

    CONSTRAINT "ScrapeRun_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SourceDocument" (
    "id" TEXT NOT NULL,
    "sourceId" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "sha256" TEXT NOT NULL,
    "fetchedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "rawText" TEXT,

    CONSTRAINT "SourceDocument_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ExtractionJob" (
    "id" TEXT NOT NULL,
    "sourceDocumentId" TEXT NOT NULL,
    "recruitmentId" TEXT,
    "model" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "extractedJson" JSONB,
    "confidenceNote" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ExtractionJob_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VerificationIssue" (
    "id" TEXT NOT NULL,
    "recruitmentId" TEXT NOT NULL,
    "field" TEXT NOT NULL,
    "severity" TEXT NOT NULL DEFAULT 'warning',
    "message" TEXT NOT NULL,
    "resolved" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "VerificationIssue_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "RecruitingAuthority_code_key" ON "RecruitingAuthority"("code");

-- CreateIndex
CREATE UNIQUE INDEX "Recruitment_slug_key" ON "Recruitment"("slug");

-- CreateIndex
CREATE INDEX "Recruitment_status_verificationState_idx" ON "Recruitment"("status", "verificationState");

-- CreateIndex
CREATE UNIQUE INDEX "Recruitment_authorityId_adNumber_key" ON "Recruitment"("authorityId", "adNumber");

-- CreateIndex
CREATE UNIQUE INDEX "EligibilityRule_recruitmentId_key" ON "EligibilityRule"("recruitmentId");

-- CreateIndex
CREATE UNIQUE INDEX "Vacancy_recruitmentId_key" ON "Vacancy"("recruitmentId");

-- CreateIndex
CREATE UNIQUE INDEX "Salary_recruitmentId_key" ON "Salary"("recruitmentId");

-- CreateIndex
CREATE UNIQUE INDEX "ApplicationFee_recruitmentId_key" ON "ApplicationFee"("recruitmentId");

-- CreateIndex
CREATE INDEX "ImportantDate_recruitmentId_idx" ON "ImportantDate"("recruitmentId");

-- CreateIndex
CREATE INDEX "RecruitmentDocument_recruitmentId_idx" ON "RecruitmentDocument"("recruitmentId");

-- CreateIndex
CREATE UNIQUE INDEX "RecruitmentUpdate_slug_key" ON "RecruitmentUpdate"("slug");

-- CreateIndex
CREATE INDEX "RecruitmentUpdate_category_publishedAt_idx" ON "RecruitmentUpdate"("category", "publishedAt");

-- CreateIndex
CREATE UNIQUE INDEX "Exam_slug_key" ON "Exam"("slug");

-- CreateIndex
CREATE INDEX "Exam_authorityId_idx" ON "Exam"("authorityId");

-- CreateIndex
CREATE INDEX "ExamStage_examId_idx" ON "ExamStage"("examId");

-- CreateIndex
CREATE INDEX "CalendarEvent_dateIso_eventType_idx" ON "CalendarEvent"("dateIso", "eventType");

-- CreateIndex
CREATE UNIQUE INDEX "Syllabus_slug_key" ON "Syllabus"("slug");

-- CreateIndex
CREATE INDEX "Subject_syllabusId_idx" ON "Subject"("syllabusId");

-- CreateIndex
CREATE INDEX "Topic_subjectId_idx" ON "Topic"("subjectId");

-- CreateIndex
CREATE INDEX "QuestionPaper_examId_year_idx" ON "QuestionPaper"("examId", "year");

-- CreateIndex
CREATE INDEX "HistoricalCutoff_examId_year_idx" ON "HistoricalCutoff"("examId", "year");

-- CreateIndex
CREATE INDEX "UserApplication_userId_idx" ON "UserApplication"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "UserApplication_userId_recruitmentId_key" ON "UserApplication"("userId", "recruitmentId");

-- CreateIndex
CREATE INDEX "ApplicationHistory_applicationId_idx" ON "ApplicationHistory"("applicationId");

-- CreateIndex
CREATE INDEX "SavedResource_userId_idx" ON "SavedResource"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "SavedResource_userId_resourceType_resourceId_key" ON "SavedResource"("userId", "resourceType", "resourceId");

-- CreateIndex
CREATE INDEX "TrackedExam_userId_idx" ON "TrackedExam"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "TrackedExam_userId_recruitmentId_key" ON "TrackedExam"("userId", "recruitmentId");

-- CreateIndex
CREATE INDEX "UserNotification_userId_unread_idx" ON "UserNotification"("userId", "unread");

-- CreateIndex
CREATE UNIQUE INDEX "NotificationPreference_userId_key" ON "NotificationPreference"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "TopicProgress_userId_topicId_key" ON "TopicProgress"("userId", "topicId");

-- CreateIndex
CREATE INDEX "DocumentChecklist_userId_idx" ON "DocumentChecklist"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "DataSource_code_key" ON "DataSource"("code");

-- CreateIndex
CREATE INDEX "ScrapeRun_sourceId_startedAt_idx" ON "ScrapeRun"("sourceId", "startedAt");

-- CreateIndex
CREATE UNIQUE INDEX "SourceDocument_sha256_key" ON "SourceDocument"("sha256");

-- CreateIndex
CREATE INDEX "SourceDocument_sourceId_idx" ON "SourceDocument"("sourceId");

-- CreateIndex
CREATE INDEX "ExtractionJob_status_idx" ON "ExtractionJob"("status");

-- CreateIndex
CREATE INDEX "VerificationIssue_resolved_idx" ON "VerificationIssue"("resolved");

-- AddForeignKey
ALTER TABLE "Recruitment" ADD CONSTRAINT "Recruitment_authorityId_fkey" FOREIGN KEY ("authorityId") REFERENCES "RecruitingAuthority"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EligibilityRule" ADD CONSTRAINT "EligibilityRule_recruitmentId_fkey" FOREIGN KEY ("recruitmentId") REFERENCES "Recruitment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Vacancy" ADD CONSTRAINT "Vacancy_recruitmentId_fkey" FOREIGN KEY ("recruitmentId") REFERENCES "Recruitment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Salary" ADD CONSTRAINT "Salary_recruitmentId_fkey" FOREIGN KEY ("recruitmentId") REFERENCES "Recruitment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ApplicationFee" ADD CONSTRAINT "ApplicationFee_recruitmentId_fkey" FOREIGN KEY ("recruitmentId") REFERENCES "Recruitment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ImportantDate" ADD CONSTRAINT "ImportantDate_recruitmentId_fkey" FOREIGN KEY ("recruitmentId") REFERENCES "Recruitment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RecruitmentDocument" ADD CONSTRAINT "RecruitmentDocument_recruitmentId_fkey" FOREIGN KEY ("recruitmentId") REFERENCES "Recruitment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RecruitmentUpdate" ADD CONSTRAINT "RecruitmentUpdate_recruitmentId_fkey" FOREIGN KEY ("recruitmentId") REFERENCES "Recruitment"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RecruitmentUpdate" ADD CONSTRAINT "RecruitmentUpdate_authorityId_fkey" FOREIGN KEY ("authorityId") REFERENCES "RecruitingAuthority"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Exam" ADD CONSTRAINT "Exam_authorityId_fkey" FOREIGN KEY ("authorityId") REFERENCES "RecruitingAuthority"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Exam" ADD CONSTRAINT "Exam_recruitmentId_fkey" FOREIGN KEY ("recruitmentId") REFERENCES "Recruitment"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExamStage" ADD CONSTRAINT "ExamStage_examId_fkey" FOREIGN KEY ("examId") REFERENCES "Exam"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CalendarEvent" ADD CONSTRAINT "CalendarEvent_examId_fkey" FOREIGN KEY ("examId") REFERENCES "Exam"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CalendarEvent" ADD CONSTRAINT "CalendarEvent_recruitmentId_fkey" FOREIGN KEY ("recruitmentId") REFERENCES "Recruitment"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Syllabus" ADD CONSTRAINT "Syllabus_examId_fkey" FOREIGN KEY ("examId") REFERENCES "Exam"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Subject" ADD CONSTRAINT "Subject_syllabusId_fkey" FOREIGN KEY ("syllabusId") REFERENCES "Syllabus"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Topic" ADD CONSTRAINT "Topic_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "Subject"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "QuestionPaper" ADD CONSTRAINT "QuestionPaper_examId_fkey" FOREIGN KEY ("examId") REFERENCES "Exam"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AnswerKey" ADD CONSTRAINT "AnswerKey_examId_fkey" FOREIGN KEY ("examId") REFERENCES "Exam"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AnswerKey" ADD CONSTRAINT "AnswerKey_recruitmentId_fkey" FOREIGN KEY ("recruitmentId") REFERENCES "Recruitment"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Result" ADD CONSTRAINT "Result_examId_fkey" FOREIGN KEY ("examId") REFERENCES "Exam"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Result" ADD CONSTRAINT "Result_recruitmentId_fkey" FOREIGN KEY ("recruitmentId") REFERENCES "Recruitment"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HistoricalCutoff" ADD CONSTRAINT "HistoricalCutoff_examId_fkey" FOREIGN KEY ("examId") REFERENCES "Exam"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserApplication" ADD CONSTRAINT "UserApplication_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserApplication" ADD CONSTRAINT "UserApplication_recruitmentId_fkey" FOREIGN KEY ("recruitmentId") REFERENCES "Recruitment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ApplicationHistory" ADD CONSTRAINT "ApplicationHistory_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "UserApplication"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SavedResource" ADD CONSTRAINT "SavedResource_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TrackedExam" ADD CONSTRAINT "TrackedExam_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TrackedExam" ADD CONSTRAINT "TrackedExam_recruitmentId_fkey" FOREIGN KEY ("recruitmentId") REFERENCES "Recruitment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserNotification" ADD CONSTRAINT "UserNotification_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "NotificationPreference" ADD CONSTRAINT "NotificationPreference_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TopicProgress" ADD CONSTRAINT "TopicProgress_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TopicProgress" ADD CONSTRAINT "TopicProgress_topicId_fkey" FOREIGN KEY ("topicId") REFERENCES "Topic"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentChecklist" ADD CONSTRAINT "DocumentChecklist_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ScrapeRun" ADD CONSTRAINT "ScrapeRun_sourceId_fkey" FOREIGN KEY ("sourceId") REFERENCES "DataSource"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SourceDocument" ADD CONSTRAINT "SourceDocument_sourceId_fkey" FOREIGN KEY ("sourceId") REFERENCES "DataSource"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExtractionJob" ADD CONSTRAINT "ExtractionJob_sourceDocumentId_fkey" FOREIGN KEY ("sourceDocumentId") REFERENCES "SourceDocument"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExtractionJob" ADD CONSTRAINT "ExtractionJob_recruitmentId_fkey" FOREIGN KEY ("recruitmentId") REFERENCES "Recruitment"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VerificationIssue" ADD CONSTRAINT "VerificationIssue_recruitmentId_fkey" FOREIGN KEY ("recruitmentId") REFERENCES "Recruitment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

