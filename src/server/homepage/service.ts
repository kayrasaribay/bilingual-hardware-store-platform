import type { Locale } from "@/generated/prisma/client";
import { prisma } from "@/lib/db/client";
import { requireAdmin } from "@/server/auth/session";
import { RuleError } from "@/server/rule-error";

import type { HomepageFeaturesInput, StorePhotosInput } from "./schemas";

/**
 * Ana sayfa içerik servisi (şartname 9.1, 9.6).
 *
 * Her iki liste de tek işlemde yazılır: gönderilen sıra kaydedilen sıradır.
 * Yazma işlemleri yetkilendirme ister; okuma ziyaretçiye açıktır.
 */

export type HomepageFeatureRow = {
  id: string;
  titleTr: string;
  titleEn: string;
  descriptionTr: string;
  descriptionEn: string;
  iconMediaId: string | null;
  isActive: boolean;
};

export type StorePhotoRow = {
  id: string;
  mediaAssetId: string;
  altTextTr: string;
  altTextEn: string;
  isActive: boolean;
};

/** Yönetim panelindeki düzenleme listesi: pasifler de görünür. */
export async function listHomepageFeatures(): Promise<HomepageFeatureRow[]> {
  const features = await prisma.homepageFeature.findMany({
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    include: { translations: true },
  });

  return features.map((feature) => {
    const tr = feature.translations.find((item) => item.locale === "TR");
    const en = feature.translations.find((item) => item.locale === "EN");

    return {
      id: feature.id,
      titleTr: tr?.title ?? "",
      titleEn: en?.title ?? "",
      descriptionTr: tr?.description ?? "",
      descriptionEn: en?.description ?? "",
      iconMediaId: feature.iconMediaId,
      isActive: feature.isActive,
    };
  });
}

/**
 * Listeyi tümüyle yeniden yazar: gönderilmeyen maddeler silinir, sıralama
 * dizideki sıradır. Tek transaction içinde yapılır; hata olursa hiçbir
 * değişiklik uygulanmaz.
 */
export async function saveHomepageFeatures(input: HomepageFeaturesInput): Promise<void> {
  await requireAdmin();
  await assertMediaExists(input.features.map((feature) => feature.iconMediaId));

  await prisma.$transaction(async (tx) => {
    const keptIds = input.features
      .map((feature) => feature.id)
      .filter((id): id is string => id !== null);

    await tx.homepageFeature.deleteMany({ where: { id: { notIn: keptIds } } });

    for (const [index, feature] of input.features.entries()) {
      const data = {
        iconMediaId: feature.iconMediaId,
        isActive: feature.isActive,
        sortOrder: index,
      };

      const translations = [
        { locale: "TR" as const, title: feature.titleTr, description: feature.descriptionTr },
        { locale: "EN" as const, title: feature.titleEn, description: feature.descriptionEn },
      ];

      if (feature.id === null) {
        await tx.homepageFeature.create({
          data: { ...data, translations: { create: translations } },
        });
        continue;
      }

      await tx.homepageFeature.update({ where: { id: feature.id }, data });

      for (const translation of translations) {
        await tx.homepageFeatureTranslation.upsert({
          where: { featureId_locale: { featureId: feature.id, locale: translation.locale } },
          create: { featureId: feature.id, ...translation },
          update: { title: translation.title, description: translation.description },
        });
      }
    }
  });
}

export async function listStorePhotos(): Promise<StorePhotoRow[]> {
  const photos = await prisma.storePhoto.findMany({
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  });

  return photos.map((photo) => ({
    id: photo.id,
    mediaAssetId: photo.mediaAssetId,
    altTextTr: photo.altTextTr,
    altTextEn: photo.altTextEn,
    isActive: photo.isActive,
  }));
}

export async function saveStorePhotos(input: StorePhotosInput): Promise<void> {
  await requireAdmin();
  await assertMediaExists(input.photos.map((photo) => photo.mediaAssetId));

  await prisma.$transaction(async (tx) => {
    await tx.storePhoto.deleteMany();
    await tx.storePhoto.createMany({
      data: input.photos.map((photo, index) => ({
        mediaAssetId: photo.mediaAssetId,
        altTextTr: photo.altTextTr,
        altTextEn: photo.altTextEn,
        isActive: photo.isActive,
        sortOrder: index,
      })),
    });
  });
}

// --- Halka açık sorgular -----------------------------------------------------

export type PublicHomepageFeature = {
  id: string;
  title: string;
  description: string;
  iconMediaId: string | null;
};

export type PublicStorePhoto = {
  id: string;
  mediaAssetId: string;
  alt: string;
};

export async function getPublicHomepageFeatures(locale: Locale): Promise<PublicHomepageFeature[]> {
  const features = await prisma.homepageFeature.findMany({
    where: { isActive: true },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    select: {
      id: true,
      iconMediaId: true,
      translations: { where: { locale }, select: { title: true, description: true } },
    },
  });

  return features
    .map((feature) => ({
      id: feature.id,
      title: feature.translations[0]?.title ?? "",
      description: feature.translations[0]?.description ?? "",
      iconMediaId: feature.iconMediaId,
    }))
    .filter((feature) => feature.title !== "");
}

export async function getPublicStorePhotos(locale: Locale): Promise<PublicStorePhoto[]> {
  const photos = await prisma.storePhoto.findMany({
    where: { isActive: true },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    select: { id: true, mediaAssetId: true, altTextTr: true, altTextEn: true },
  });

  return photos.map((photo) => ({
    id: photo.id,
    mediaAssetId: photo.mediaAssetId,
    alt: locale === "TR" ? photo.altTextTr : photo.altTextEn,
  }));
}

/** Seçilen görsellerin gerçekten var olduğu doğrulanır. */
async function assertMediaExists(ids: (string | null)[]): Promise<void> {
  const mediaIds = ids.filter((id): id is string => id !== null);

  if (mediaIds.length === 0) {
    return;
  }

  const found = await prisma.mediaAsset.count({
    where: { id: { in: mediaIds }, deletedAt: null },
  });

  if (found !== new Set(mediaIds).size) {
    throw new RuleError("Seçilen görsellerden biri bulunamadı.");
  }
}
