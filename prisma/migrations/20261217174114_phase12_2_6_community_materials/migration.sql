-- CreateEnum
CREATE TYPE "MaterialCategory" AS ENUM ('NOTES', 'SYLLABUS_GUIDE', 'SOLVED_PAPER', 'FORMULA_SHEET', 'CURRENT_AFFAIRS', 'OTHER');

-- CreateEnum
CREATE TYPE "MaterialLanguage" AS ENUM ('EN', 'GU', 'BILINGUAL');

-- CreateEnum
CREATE TYPE "MaterialStatus" AS ENUM ('RESERVED', 'QUARANTINED', 'PENDING_REVIEW', 'APPROVED', 'REJECTED', 'HIDDEN', 'EXPIRED', 'DELETE_PENDING', 'PURGED');

-- CreateEnum
CREATE TYPE "MaterialScanVerdict" AS ENUM ('NOT_SCANNED', 'CLEAN', 'INFECTED', 'SCAN_FAILED');

-- CreateEnum
CREATE TYPE "MaterialRetentionState" AS ENUM ('ACTIVE', 'REVIEW_REQUIRED', 'EXPIRY_PENDING', 'EXPIRED');

-- CreateEnum
CREATE TYPE "ReservationState" AS ENUM ('PENDING', 'FINALIZED', 'EXPIRED', 'FAILED');

-- CreateEnum
CREATE TYPE "MaterialReportReason" AS ENUM ('COPYRIGHT', 'PERSONAL_PII', 'LEAKED_PAPER', 'SPAM', 'MISLEADING', 'OTHER');

-- CreateEnum
CREATE TYPE "MaterialReportStatus" AS ENUM ('OPEN', 'REVIEWED', 'DISMISSED');

-- CreateTable
CREATE TABLE "CommunityMaterial" (
    "id" TEXT NOT NULL,
    "publicId" TEXT NOT NULL,
    "uploaderId" TEXT,
    "examId" TEXT NOT NULL,
    "stageId" TEXT,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "category" "MaterialCategory" NOT NULL,
    "language" "MaterialLanguage" NOT NULL,
    "declaredBytes" INTEGER NOT NULL,
    "actualBytes" INTEGER,
    "sha256" TEXT,
    "storageKey" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL DEFAULT 'application/pdf',
    "status" "MaterialStatus" NOT NULL DEFAULT 'RESERVED',
    "scanVerdict" "MaterialScanVerdict" NOT NULL DEFAULT 'NOT_SCANNED',
    "retentionState" "MaterialRetentionState" NOT NULL DEFAULT 'ACTIVE',
    "policyVersion" TEXT NOT NULL DEFAULT 'v1',
    "moderationReasonCode" TEXT,
    "moderatedAt" TIMESTAMP(3),
    "accessExpiresAt" TIMESTAMP(3),
    "retentionDeadlineAt" TIMESTAMP(3) NOT NULL,
    "cleanupStatus" TEXT,
    "cleanupAttempts" INTEGER NOT NULL DEFAULT 0,
    "cleanupNextRetryAt" TIMESTAMP(3),
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CommunityMaterial_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MaterialUploadReservation" (
    "id" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "materialId" TEXT NOT NULL,
    "examId" TEXT NOT NULL,
    "stageId" TEXT,
    "stagingKey" TEXT NOT NULL,
    "declaredBytes" INTEGER NOT NULL,
    "actualBytes" INTEGER,
    "idempotencyKey" TEXT NOT NULL,
    "state" "ReservationState" NOT NULL DEFAULT 'PENDING',
    "signedPutExpiresAt" TIMESTAMP(3) NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "retryCount" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MaterialUploadReservation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MaterialReport" (
    "id" TEXT NOT NULL,
    "materialId" TEXT NOT NULL,
    "reporterId" TEXT NOT NULL,
    "reason" "MaterialReportReason" NOT NULL,
    "note" TEXT,
    "status" "MaterialReportStatus" NOT NULL DEFAULT 'OPEN',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MaterialReport_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MaterialModerationEvent" (
    "id" TEXT NOT NULL,
    "materialId" TEXT NOT NULL,
    "actorId" TEXT,
    "fromStatus" "MaterialStatus" NOT NULL,
    "toStatus" "MaterialStatus" NOT NULL,
    "reasonCode" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MaterialModerationEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MaterialQuotaLedger" (
    "id" TEXT NOT NULL,
    "activeBytes" INTEGER NOT NULL DEFAULT 0,
    "pendingBytes" INTEGER NOT NULL DEFAULT 0,
    "deletingBytes" INTEGER NOT NULL DEFAULT 0,
    "dailyAttempts" INTEGER NOT NULL DEFAULT 0,
    "dailyIstDate" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MaterialQuotaLedger_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ExamCompletionEvidence" (
    "id" TEXT NOT NULL,
    "examId" TEXT NOT NULL,
    "stageId" TEXT,
    "completedAt" TIMESTAMP(3),
    "completedDateIso" TEXT,
    "isDateOnly" BOOLEAN NOT NULL DEFAULT true,
    "sourceUrl" TEXT NOT NULL,
    "reviewerId" TEXT,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ExamCompletionEvidence_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "CommunityMaterial_publicId_key" ON "CommunityMaterial"("publicId");

-- CreateIndex
CREATE UNIQUE INDEX "CommunityMaterial_storageKey_key" ON "CommunityMaterial"("storageKey");

-- CreateIndex
CREATE INDEX "CommunityMaterial_examId_status_scanVerdict_accessExpiresAt_idx" ON "CommunityMaterial"("examId", "status", "scanVerdict", "accessExpiresAt");

-- CreateIndex
CREATE INDEX "CommunityMaterial_uploaderId_createdAt_idx" ON "CommunityMaterial"("uploaderId", "createdAt");

-- CreateIndex
CREATE INDEX "CommunityMaterial_status_cleanupNextRetryAt_idx" ON "CommunityMaterial"("status", "cleanupNextRetryAt");

-- CreateIndex
CREATE INDEX "CommunityMaterial_accessExpiresAt_idx" ON "CommunityMaterial"("accessExpiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "MaterialUploadReservation_materialId_key" ON "MaterialUploadReservation"("materialId");

-- CreateIndex
CREATE UNIQUE INDEX "MaterialUploadReservation_stagingKey_key" ON "MaterialUploadReservation"("stagingKey");

-- CreateIndex
CREATE INDEX "MaterialUploadReservation_state_expiresAt_idx" ON "MaterialUploadReservation"("state", "expiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "MaterialUploadReservation_ownerId_idempotencyKey_key" ON "MaterialUploadReservation"("ownerId", "idempotencyKey");

-- CreateIndex
CREATE INDEX "MaterialReport_status_createdAt_idx" ON "MaterialReport"("status", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "MaterialReport_materialId_reporterId_key" ON "MaterialReport"("materialId", "reporterId");

-- CreateIndex
CREATE INDEX "MaterialModerationEvent_materialId_createdAt_idx" ON "MaterialModerationEvent"("materialId", "createdAt");

-- CreateIndex
CREATE INDEX "ExamCompletionEvidence_examId_stageId_idx" ON "ExamCompletionEvidence"("examId", "stageId");

-- AddForeignKey
ALTER TABLE "CommunityMaterial" ADD CONSTRAINT "CommunityMaterial_uploaderId_fkey" FOREIGN KEY ("uploaderId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommunityMaterial" ADD CONSTRAINT "CommunityMaterial_examId_fkey" FOREIGN KEY ("examId") REFERENCES "Exam"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommunityMaterial" ADD CONSTRAINT "CommunityMaterial_stageId_fkey" FOREIGN KEY ("stageId") REFERENCES "ExamStage"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MaterialUploadReservation" ADD CONSTRAINT "MaterialUploadReservation_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MaterialUploadReservation" ADD CONSTRAINT "MaterialUploadReservation_materialId_fkey" FOREIGN KEY ("materialId") REFERENCES "CommunityMaterial"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MaterialReport" ADD CONSTRAINT "MaterialReport_materialId_fkey" FOREIGN KEY ("materialId") REFERENCES "CommunityMaterial"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MaterialReport" ADD CONSTRAINT "MaterialReport_reporterId_fkey" FOREIGN KEY ("reporterId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MaterialModerationEvent" ADD CONSTRAINT "MaterialModerationEvent_materialId_fkey" FOREIGN KEY ("materialId") REFERENCES "CommunityMaterial"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MaterialModerationEvent" ADD CONSTRAINT "MaterialModerationEvent_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExamCompletionEvidence" ADD CONSTRAINT "ExamCompletionEvidence_examId_fkey" FOREIGN KEY ("examId") REFERENCES "Exam"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExamCompletionEvidence" ADD CONSTRAINT "ExamCompletionEvidence_stageId_fkey" FOREIGN KEY ("stageId") REFERENCES "ExamStage"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExamCompletionEvidence" ADD CONSTRAINT "ExamCompletionEvidence_reviewerId_fkey" FOREIGN KEY ("reviewerId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
