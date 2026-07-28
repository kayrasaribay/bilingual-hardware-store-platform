-- CreateEnum
CREATE TYPE "InquiryNotificationStatus" AS ENUM ('PENDING', 'SENT', 'FAILED', 'SKIPPED');

-- AlterTable
ALTER TABLE "Inquiry" ADD COLUMN     "notificationAttemptedAt" TIMESTAMP(3),
ADD COLUMN     "notificationError" TEXT,
ADD COLUMN     "notificationStatus" "InquiryNotificationStatus" NOT NULL DEFAULT 'PENDING';

-- CreateTable
CREATE TABLE "InquiryInternalNote" (
    "id" TEXT NOT NULL,
    "inquiryId" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "createdByAdminId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "InquiryInternalNote_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "InquirySubmissionAttempt" (
    "id" TEXT NOT NULL,
    "ipAddress" TEXT,
    "contentHash" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "InquirySubmissionAttempt_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "InquiryInternalNote_inquiryId_createdAt_idx" ON "InquiryInternalNote"("inquiryId", "createdAt");

-- CreateIndex
CREATE INDEX "InquirySubmissionAttempt_ipAddress_createdAt_idx" ON "InquirySubmissionAttempt"("ipAddress", "createdAt");

-- CreateIndex
CREATE INDEX "InquirySubmissionAttempt_contentHash_createdAt_idx" ON "InquirySubmissionAttempt"("contentHash", "createdAt");

-- CreateIndex
CREATE INDEX "InquirySubmissionAttempt_createdAt_idx" ON "InquirySubmissionAttempt"("createdAt");

-- CreateIndex
CREATE INDEX "Inquiry_archivedAt_idx" ON "Inquiry"("archivedAt");

-- AddForeignKey
ALTER TABLE "InquiryInternalNote" ADD CONSTRAINT "InquiryInternalNote_inquiryId_fkey" FOREIGN KEY ("inquiryId") REFERENCES "Inquiry"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InquiryInternalNote" ADD CONSTRAINT "InquiryInternalNote_createdByAdminId_fkey" FOREIGN KEY ("createdByAdminId") REFERENCES "AdminUser"("id") ON DELETE SET NULL ON UPDATE CASCADE;
