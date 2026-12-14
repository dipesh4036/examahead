-- AlterTable
ALTER TABLE "EligibilityRule" ADD COLUMN     "ageCutoffDateIso" TEXT,
ADD COLUMN     "languageReq" TEXT;

-- AlterTable
ALTER TABLE "ExtractionJob" ADD COLUMN     "schemaVersion" TEXT NOT NULL DEFAULT 'v1';

-- AlterTable
ALTER TABLE "Recruitment" ADD COLUMN     "fieldEvidenceJson" JSONB;

-- AlterTable
ALTER TABLE "RecruitmentUpdate" ADD COLUMN     "revisionHistoryJson" JSONB;

-- CreateTable
CREATE TABLE "ApiRateLimitBucket" (
    "key" TEXT NOT NULL,
    "count" INTEGER NOT NULL DEFAULT 1,
    "resetAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ApiRateLimitBucket_pkey" PRIMARY KEY ("key")
);

-- CreateIndex
CREATE INDEX "ExtractionJob_sourceDocumentId_model_schemaVersion_idx" ON "ExtractionJob"("sourceDocumentId", "model", "schemaVersion");

