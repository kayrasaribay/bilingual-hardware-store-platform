import { z } from "zod";

import { optionalMediaId, text } from "@/lib/validation/fields";

/**
 * Ana sayfa içerik şemaları (şartname 9.1, 9.6).
 *
 * "Neden bizi tercih etmelisiniz" maddeleri ve mağaza fotoğrafları yönetim
 * panelinden düzenlenir; her ikisi de sıralanabilir ve pasife alınabilir.
 */

/** Listede tutulabilecek üst sınırlar; ana sayfa uzayıp okunmaz hale gelmesin. */
export const MAX_HOMEPAGE_FEATURES = 12;
export const MAX_STORE_PHOTOS = 24;

export const homepageFeatureSchema = z.object({
  id: z.union([z.uuid(), z.literal("")]).transform((value) => (value === "" ? null : value)),
  titleTr: text(80),
  titleEn: text(80),
  descriptionTr: text(300),
  descriptionEn: text(300),
  iconMediaId: optionalMediaId,
  isActive: z.boolean(),
});

export const homepageFeaturesSchema = z
  .object({
    features: z
      .array(homepageFeatureSchema)
      .max(MAX_HOMEPAGE_FEATURES, `En fazla ${MAX_HOMEPAGE_FEATURES} madde eklenebilir.`),
  })
  .transform((data) => ({
    // Tamamen boş satırlar kaydedilmez.
    features: data.features.filter(
      (feature) =>
        feature.titleTr !== "" ||
        feature.titleEn !== "" ||
        feature.descriptionTr !== "" ||
        feature.descriptionEn !== "",
    ),
  }))
  .superRefine((data, ctx) => {
    // İçerik iki dilde göründüğü için her iki dilde başlık zorunludur
    // (şartname 20.3).
    data.features.forEach((feature, index) => {
      if (feature.titleTr === "") {
        ctx.addIssue({
          code: "custom",
          path: ["features", index, "titleTr"],
          message: "Türkçe başlık zorunludur.",
        });
      }

      if (feature.titleEn === "") {
        ctx.addIssue({
          code: "custom",
          path: ["features", index, "titleEn"],
          message: "İngilizce başlık zorunludur.",
        });
      }
    });
  });

export const storePhotoSchema = z.object({
  mediaAssetId: z.uuid("Geçersiz görsel."),
  altTextTr: text(160),
  altTextEn: text(160),
  isActive: z.boolean(),
});

export const storePhotosSchema = z
  .object({
    photos: z
      .array(storePhotoSchema)
      .max(MAX_STORE_PHOTOS, `En fazla ${MAX_STORE_PHOTOS} fotoğraf eklenebilir.`),
  })
  .superRefine((data, ctx) => {
    const ids = data.photos.map((photo) => photo.mediaAssetId);

    if (new Set(ids).size !== ids.length) {
      ctx.addIssue({
        code: "custom",
        path: ["photos"],
        message: "Aynı fotoğraf birden fazla kez eklenemez.",
      });
    }
  });

export type HomepageFeatureInput = z.infer<typeof homepageFeatureSchema>;
export type HomepageFeaturesInput = z.infer<typeof homepageFeaturesSchema>;
export type StorePhotoInput = z.infer<typeof storePhotoSchema>;
export type StorePhotosInput = z.infer<typeof storePhotosSchema>;
