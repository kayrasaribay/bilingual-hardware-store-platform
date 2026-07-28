import { z } from "zod";

import { slugify } from "@/lib/slug";
import { sortOrderSchema, text } from "@/lib/validation/fields";

/**
 * Ürün doğrulama şemaları (şartname 11, 18.4, 30.2).
 *
 * Fiyat, sepet, ödeme, stok adedi ve ürün varyantı bilinçli olarak yoktur
 * (şartname 3.2, 3.3, 11.4).
 */

export const STOCK_STATUSES = ["IN_STOCK", "LIMITED_STOCK", "CONTACT_US", "OUT_OF_STOCK"] as const;

export const SALES_UNITS = [
  "PIECE",
  "METER",
  "PACKAGE",
  "BOX",
  "KILOGRAM",
  "LITER",
  "LENGTH",
  "ROLL",
  "SET",
  "OTHER",
] as const;

export const PUBLICATION_STATUSES = ["DRAFT", "PUBLISHED", "ARCHIVED"] as const;

/** Panelde gösterilen Türkçe etiketler (şartname 18.1: teknik terim gösterme). */
export const STOCK_STATUS_LABELS: Record<(typeof STOCK_STATUSES)[number], string> = {
  IN_STOCK: "Stokta Var",
  LIMITED_STOCK: "Sınırlı Stok",
  CONTACT_US: "İletişime Geçin",
  OUT_OF_STOCK: "Stokta Yok",
};

export const SALES_UNIT_LABELS: Record<(typeof SALES_UNITS)[number], string> = {
  PIECE: "Adet",
  METER: "Metre",
  PACKAGE: "Paket",
  BOX: "Kutu",
  KILOGRAM: "Kilogram",
  LITER: "Litre",
  LENGTH: "Boy",
  ROLL: "Rulo",
  SET: "Takım",
  OTHER: "Diğer",
};

export const PUBLICATION_STATUS_LABELS: Record<(typeof PUBLICATION_STATUSES)[number], string> = {
  DRAFT: "Taslak",
  PUBLISHED: "Yayında",
  ARCHIVED: "Arşiv",
};

/** Bir ürüne eklenebilecek görsel sayısı üst sınırı. */
export const MAX_PRODUCT_IMAGES = 12;

/** Bir üründe tutulabilecek teknik özellik satırı üst sınırı. */
export const MAX_PRODUCT_SPECIFICATIONS = 40;

const optionalText = (max: number) => text(max).transform((v) => (v === "" ? null : v));

/**
 * Ürün görseli. İlk sıradaki görsel ana görseldir (şartname 23.5).
 * Alternatif metin boş bırakılırsa ürün adından üretilir (şartname 23.4).
 */
export const productImageSchema = z.object({
  mediaAssetId: z.uuid("Geçersiz görsel."),
  altTextTr: text(160),
  altTextEn: text(160),
});

/** Teknik özellik satırı (şartname 11.7). */
export const productSpecificationSchema = z.object({
  labelTr: text(80),
  labelEn: text(80),
  valueTr: text(160),
  valueEn: text(160),
});

export const productSchema = z
  .object({
    nameTr: text(160).min(1, "Türkçe ad zorunludur."),
    nameEn: text(160).min(1, "İngilizce ad zorunludur."),
    slugTr: text(80),
    slugEn: text(80),
    categoryId: z.uuid("Kategori seçilmelidir."),
    brandId: z
      .union([z.uuid("Geçersiz marka seçimi."), z.literal("")])
      .transform((value) => (value === "" ? null : value)),
    sku: optionalText(60),
    externalId: optionalText(60),
    stockStatus: z.enum(STOCK_STATUSES, { message: "Geçerli bir stok durumu seçin." }),
    salesUnit: z.enum(SALES_UNITS, { message: "Geçerli bir satış birimi seçin." }),
    customUnitTr: optionalText(40),
    customUnitEn: optionalText(40),
    shortDescriptionTr: text(400),
    shortDescriptionEn: text(400),
    descriptionTr: text(4000),
    descriptionEn: text(4000),
    usageAreasTr: z.array(text(160).min(1)).max(20, "En fazla 20 kullanım alanı eklenebilir."),
    usageAreasEn: z.array(text(160).min(1)).max(20, "En fazla 20 kullanım alanı eklenebilir."),
    seoTitleTr: text(70),
    seoTitleEn: text(70),
    seoDescriptionTr: text(180),
    seoDescriptionEn: text(180),
    images: z
      .array(productImageSchema)
      .max(MAX_PRODUCT_IMAGES, `Bir ürüne en fazla ${MAX_PRODUCT_IMAGES} görsel eklenebilir.`),
    specifications: z
      .array(productSpecificationSchema)
      .max(
        MAX_PRODUCT_SPECIFICATIONS,
        `En fazla ${MAX_PRODUCT_SPECIFICATIONS} teknik özellik eklenebilir.`,
      ),
    isFeatured: z.boolean(),
    isActive: z.boolean(),
    publicationStatus: z.enum(PUBLICATION_STATUSES, { message: "Geçerli bir yayın durumu seçin." }),
    sortOrder: sortOrderSchema,
  })
  .transform((data) => ({
    ...data,
    slugTr: slugify(data.slugTr === "" ? data.nameTr : data.slugTr),
    slugEn: slugify(data.slugEn === "" ? data.nameEn : data.slugEn),
    // Boş satırlar kaydedilmez.
    specifications: data.specifications.filter(
      (row) => row.labelTr !== "" || row.labelEn !== "" || row.valueTr !== "" || row.valueEn !== "",
    ),
  }))
  .superRefine((data, ctx) => {
    if (data.slugTr === "") {
      ctx.addIssue({
        code: "custom",
        path: ["slugTr"],
        message: "Türkçe slug üretilemedi. Lütfen elle girin.",
      });
    }

    if (data.slugEn === "") {
      ctx.addIssue({
        code: "custom",
        path: ["slugEn"],
        message: "İngilizce slug üretilemedi. Lütfen elle girin.",
      });
    }

    // "Diğer" biriminde özel birim adları zorunludur (şartname 11.5, 30.2).
    if (data.salesUnit === "OTHER") {
      if (data.customUnitTr === null) {
        ctx.addIssue({
          code: "custom",
          path: ["customUnitTr"],
          message: "Satış birimi Diğer seçildiğinde Türkçe birim adı zorunludur.",
        });
      }

      if (data.customUnitEn === null) {
        ctx.addIssue({
          code: "custom",
          path: ["customUnitEn"],
          message: "Satış birimi Diğer seçildiğinde İngilizce birim adı zorunludur.",
        });
      }
    }

    // Aynı görsel iki kez eklenemez.
    const mediaIds = data.images.map((image) => image.mediaAssetId);

    if (new Set(mediaIds).size !== mediaIds.length) {
      ctx.addIssue({
        code: "custom",
        path: ["images"],
        message: "Aynı görsel birden fazla kez eklenemez.",
      });
    }

    // Teknik özelliklerde etiket zorunlu, aynı etiket tekrar edemez.
    const labels = new Set<string>();

    data.specifications.forEach((row, index) => {
      if (row.labelTr === "") {
        ctx.addIssue({
          code: "custom",
          path: ["specifications", index, "labelTr"],
          message: "Özellik adı zorunludur.",
        });
      }

      const key = row.labelTr.toLocaleLowerCase("tr");

      if (key !== "" && labels.has(key)) {
        ctx.addIssue({
          code: "custom",
          path: ["specifications", index, "labelTr"],
          message: "Bu özellik adı zaten kullanılmış.",
        });
      }

      labels.add(key);
    });
  });

export type ProductInput = z.infer<typeof productSchema>;
export type ProductImageInput = z.infer<typeof productImageSchema>;

/**
 * Yayınlama doğrulaması (şartname 18.4).
 * Ürün yayına alınmadan önce bu alanlar dolu olmalıdır.
 */
export function publishBlockers(input: ProductInput): string[] {
  const blockers: string[] = [];

  if (input.nameTr === "") blockers.push("Türkçe ad");
  if (input.nameEn === "") blockers.push("İngilizce ad");
  if (input.shortDescriptionTr === "") blockers.push("Türkçe kısa açıklama");
  if (input.shortDescriptionEn === "") blockers.push("İngilizce kısa açıklama");

  return blockers;
}
