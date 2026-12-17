-- AlterTable
ALTER TABLE "MaterialUploadReservation" ADD COLUMN     "requestFingerprint" TEXT,
ADD COLUMN     "reservedSealedKey" TEXT,
ADD COLUMN     "stagingCleanupAfterAt" TIMESTAMP(3);

-- CreateIndex
CREATE UNIQUE INDEX "MaterialUploadReservation_reservedSealedKey_key" ON "MaterialUploadReservation"("reservedSealedKey");

