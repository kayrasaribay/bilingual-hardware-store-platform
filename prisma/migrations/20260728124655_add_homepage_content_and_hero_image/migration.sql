-- AlterTable
ALTER TABLE "SiteSettings" ADD COLUMN     "heroImageMediaId" TEXT;

-- AlterTable
ALTER TABLE "SiteSettingsTranslation" ADD COLUMN     "heroImageAlt" TEXT NOT NULL DEFAULT '';

-- CreateTable
CREATE TABLE "HomepageFeature" (
    "id" TEXT NOT NULL,
    "iconMediaId" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "HomepageFeature_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HomepageFeatureTranslation" (
    "id" TEXT NOT NULL,
    "featureId" TEXT NOT NULL,
    "locale" "Locale" NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',

    CONSTRAINT "HomepageFeatureTranslation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StorePhoto" (
    "id" TEXT NOT NULL,
    "mediaAssetId" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "altTextTr" TEXT NOT NULL DEFAULT '',
    "altTextEn" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StorePhoto_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "HomepageFeature_isActive_sortOrder_idx" ON "HomepageFeature"("isActive", "sortOrder");

-- CreateIndex
CREATE UNIQUE INDEX "HomepageFeatureTranslation_featureId_locale_key" ON "HomepageFeatureTranslation"("featureId", "locale");

-- CreateIndex
CREATE INDEX "StorePhoto_isActive_sortOrder_idx" ON "StorePhoto"("isActive", "sortOrder");

-- AddForeignKey
ALTER TABLE "SiteSettings" ADD CONSTRAINT "SiteSettings_heroImageMediaId_fkey" FOREIGN KEY ("heroImageMediaId") REFERENCES "MediaAsset"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HomepageFeature" ADD CONSTRAINT "HomepageFeature_iconMediaId_fkey" FOREIGN KEY ("iconMediaId") REFERENCES "MediaAsset"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HomepageFeatureTranslation" ADD CONSTRAINT "HomepageFeatureTranslation_featureId_fkey" FOREIGN KEY ("featureId") REFERENCES "HomepageFeature"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StorePhoto" ADD CONSTRAINT "StorePhoto_mediaAssetId_fkey" FOREIGN KEY ("mediaAssetId") REFERENCES "MediaAsset"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
