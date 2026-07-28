-- CreateEnum
CREATE TYPE "ImportJobStatus" AS ENUM ('VALIDATED', 'APPLIED', 'CANCELLED', 'FAILED');

-- CreateEnum
CREATE TYPE "ImportRowStatus" AS ENUM ('CREATE', 'UPDATE', 'SKIP', 'ERROR', 'CREATED', 'UPDATED');

-- CreateEnum
CREATE TYPE "ImportDuplicateMode" AS ENUM ('UPDATE_EXISTING', 'SKIP_DUPLICATES', 'CREATE_ONLY');

-- CreateTable
CREATE TABLE "ImportJob" (
    "id" TEXT NOT NULL,
    "status" "ImportJobStatus" NOT NULL DEFAULT 'VALIDATED',
    "originalFilename" TEXT NOT NULL,
    "mode" "ImportDuplicateMode" NOT NULL,
    "options" JSONB NOT NULL DEFAULT '{}',
    "totalRows" INTEGER NOT NULL DEFAULT 0,
    "successRows" INTEGER NOT NULL DEFAULT 0,
    "failedRows" INTEGER NOT NULL DEFAULT 0,
    "warningRows" INTEGER NOT NULL DEFAULT 0,
    "startedByAdminId" TEXT,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),
    "resultFileKey" TEXT,

    CONSTRAINT "ImportJob_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ImportRowResult" (
    "id" TEXT NOT NULL,
    "importJobId" TEXT NOT NULL,
    "rowNumber" INTEGER NOT NULL,
    "status" "ImportRowStatus" NOT NULL,
    "isWarning" BOOLEAN NOT NULL DEFAULT false,
    "externalId" TEXT,
    "sku" TEXT,
    "message" TEXT,
    "rawData" JSONB NOT NULL,

    CONSTRAINT "ImportRowResult_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ImportJob_startedAt_idx" ON "ImportJob"("startedAt");

-- CreateIndex
CREATE INDEX "ImportJob_status_idx" ON "ImportJob"("status");

-- CreateIndex
CREATE INDEX "ImportRowResult_importJobId_rowNumber_idx" ON "ImportRowResult"("importJobId", "rowNumber");

-- CreateIndex
CREATE INDEX "ImportRowResult_importJobId_status_idx" ON "ImportRowResult"("importJobId", "status");

-- AddForeignKey
ALTER TABLE "ImportJob" ADD CONSTRAINT "ImportJob_startedByAdminId_fkey" FOREIGN KEY ("startedByAdminId") REFERENCES "AdminUser"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ImportRowResult" ADD CONSTRAINT "ImportRowResult_importJobId_fkey" FOREIGN KEY ("importJobId") REFERENCES "ImportJob"("id") ON DELETE CASCADE ON UPDATE CASCADE;
