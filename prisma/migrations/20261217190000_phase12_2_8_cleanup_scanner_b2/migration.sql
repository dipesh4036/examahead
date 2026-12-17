-- AlterTable
ALTER TABLE "CommunityMaterial" ADD COLUMN     "evidenceRevision" INTEGER,
ADD COLUMN     "purgedAt" TIMESTAMP(3),
ADD COLUMN     "scannedAt" TIMESTAMP(3),
ADD COLUMN     "scannedSha256" TEXT,
ADD COLUMN     "scannerEngine" TEXT,
ADD COLUMN     "scannerSignatureVersion" TEXT,
ADD COLUMN     "sealedVersionId" TEXT;

-- AlterTable
ALTER TABLE "ExamCompletionEvidence" ADD COLUMN     "authority" TEXT,
ADD COLUMN     "evidenceType" TEXT NOT NULL DEFAULT 'OFFICIAL_NOTICE',
ADD COLUMN     "observedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "state" TEXT NOT NULL DEFAULT 'CONFIRMED';

-- AlterTable
ALTER TABLE "MaterialQuotaLedger" ADD COLUMN     "dailyDownloads" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "dailyEgressBytes" BIGINT NOT NULL DEFAULT 0,
ADD COLUMN     "monthlyEgressBytes" BIGINT NOT NULL DEFAULT 0,
ADD COLUMN     "monthlyIstMonth" TEXT,
ALTER COLUMN "activeBytes" SET DATA TYPE BIGINT,
ALTER COLUMN "pendingBytes" SET DATA TYPE BIGINT,
ALTER COLUMN "deletingBytes" SET DATA TYPE BIGINT;

-- AlterTable
ALTER TABLE "MaterialUploadReservation" ADD COLUMN     "stagingVersionId" TEXT;

-- CreateTable
CREATE TABLE "MaterialCleanupJob" (
    "id" TEXT NOT NULL,
    "materialId" TEXT,
    "reservationId" TEXT,
    "storageKey" TEXT NOT NULL,
    "versionId" TEXT,
    "purpose" TEXT NOT NULL,
    "bytes" BIGINT NOT NULL DEFAULT 0,
    "ownerLedgerId" TEXT,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "leaseOwner" TEXT,
    "leaseExpiresAt" TIMESTAMP(3),
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "nextRetryAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastErrorCode" TEXT,
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MaterialCleanupJob_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MaterialScanJob" (
    "id" TEXT NOT NULL,
    "materialId" TEXT NOT NULL,
    "storageKey" TEXT NOT NULL,
    "sealedVersionId" TEXT,
    "expectedSha256" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "leaseOwner" TEXT,
    "leaseExpiresAt" TIMESTAMP(3),
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "nextRetryAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastErrorCode" TEXT,
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MaterialScanJob_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "MaterialCleanupJob_status_nextRetryAt_idx" ON "MaterialCleanupJob"("status", "nextRetryAt");

-- CreateIndex
CREATE INDEX "MaterialCleanupJob_materialId_idx" ON "MaterialCleanupJob"("materialId");

-- CreateIndex
CREATE INDEX "MaterialCleanupJob_storageKey_idx" ON "MaterialCleanupJob"("storageKey");

-- CreateIndex
CREATE INDEX "MaterialScanJob_status_nextRetryAt_idx" ON "MaterialScanJob"("status", "nextRetryAt");

-- CreateIndex
CREATE INDEX "MaterialScanJob_materialId_idx" ON "MaterialScanJob"("materialId");

