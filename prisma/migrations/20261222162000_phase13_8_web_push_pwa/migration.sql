-- CreateTable
CREATE TABLE "PushSubscription" (
    "id" TEXT NOT NULL,
    "userId" TEXT,
    "endpoint" TEXT NOT NULL,
    "p256dh" TEXT NOT NULL,
    "auth" TEXT NOT NULL,
    "language" TEXT NOT NULL DEFAULT 'en',
    "boards" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "newRecruitments" BOOLEAN NOT NULL DEFAULT true,
    "appDeadlines" BOOLEAN NOT NULL DEFAULT true,
    "examReminders" BOOLEAN NOT NULL DEFAULT true,
    "callLettersAndResults" BOOLEAN NOT NULL DEFAULT true,
    "dateChanges" BOOLEAN NOT NULL DEFAULT true,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "failureCount" INTEGER NOT NULL DEFAULT 0,
    "lastError" TEXT,
    "lastNotifiedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PushSubscription_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "NotificationDispatchQueue" (
    "id" TEXT NOT NULL,
    "dedupKey" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "authorityCode" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "titleGu" TEXT,
    "body" TEXT NOT NULL,
    "bodyGu" TEXT,
    "targetUrl" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "nextRetryAt" TIMESTAMP(3),
    "lastError" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "sentAt" TIMESTAMP(3),

    CONSTRAINT "NotificationDispatchQueue_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PushSubscription_endpoint_key" ON "PushSubscription"("endpoint");

-- CreateIndex
CREATE INDEX "PushSubscription_userId_idx" ON "PushSubscription"("userId");

-- CreateIndex
CREATE INDEX "PushSubscription_active_idx" ON "PushSubscription"("active");

-- CreateIndex
CREATE UNIQUE INDEX "NotificationDispatchQueue_dedupKey_key" ON "NotificationDispatchQueue"("dedupKey");

-- CreateIndex
CREATE INDEX "NotificationDispatchQueue_status_nextRetryAt_idx" ON "NotificationDispatchQueue"("status", "nextRetryAt");

-- CreateIndex
CREATE INDEX "NotificationDispatchQueue_authorityCode_idx" ON "NotificationDispatchQueue"("authorityCode");

-- AddForeignKey
ALTER TABLE "PushSubscription" ADD CONSTRAINT "PushSubscription_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
