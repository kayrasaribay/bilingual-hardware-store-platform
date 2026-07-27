-- AlterTable
ALTER TABLE "SiteSettings" ADD COLUMN     "businessType" TEXT,
ADD COLUMN     "logoVariant" TEXT NOT NULL DEFAULT 'DARK',
ADD COLUMN     "siteVerificationCodes" JSONB NOT NULL DEFAULT '{}',
ADD COLUMN     "socialShareImageMediaId" TEXT,
ADD COLUMN     "taxInfo" TEXT;

-- AddForeignKey
ALTER TABLE "SiteSettings" ADD CONSTRAINT "SiteSettings_socialShareImageMediaId_fkey" FOREIGN KEY ("socialShareImageMediaId") REFERENCES "MediaAsset"("id") ON DELETE SET NULL ON UPDATE CASCADE;
