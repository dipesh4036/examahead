-- DropIndex
DROP INDEX "ExtractionJob_status_idx";

-- AlterTable
ALTER TABLE "EligibilityRule" ADD COLUMN     "allowedGenders" TEXT[],
ADD COLUMN     "categoryRelaxationJson" JSONB,
ADD COLUMN     "maxAgeCap" INTEGER,
ALTER COLUMN "reservedRelaxation" DROP NOT NULL,
ALTER COLUMN "reservedRelaxation" DROP DEFAULT,
ALTER COLUMN "educationSummary" DROP NOT NULL,
ALTER COLUMN "domicileRequired" DROP NOT NULL,
ALTER COLUMN "domicileRequired" DROP DEFAULT;

-- AlterTable
ALTER TABLE "ExtractionJob" ADD COLUMN     "attempts" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "errorMessage" TEXT,
ADD COLUMN     "nextRetryAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "Recruitment" ADD COLUMN     "publishedAtIso" TEXT,
ALTER COLUMN "jobClass" DROP NOT NULL,
ALTER COLUMN "jobClass" DROP DEFAULT,
ALTER COLUMN "employmentType" DROP NOT NULL,
ALTER COLUMN "employmentType" DROP DEFAULT,
ALTER COLUMN "status" DROP NOT NULL,
ALTER COLUMN "status" DROP DEFAULT;

-- CreateTable
CREATE TABLE "IngestionLock" (
    "id" TEXT NOT NULL,
    "owner" TEXT NOT NULL,
    "acquiredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "IngestionLock_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ExtractionJob_status_nextRetryAt_idx" ON "ExtractionJob"("status", "nextRetryAt");

-- CreateIndex
CREATE INDEX "Recruitment_verificationState_updatedAt_idx" ON "Recruitment"("verificationState", "updatedAt");

