import { z } from "zod";

import { slugify } from "@/lib/slug";
import { optionalMediaId, sortOrderSchema, text } from "@/lib/validation/fields";

/**
 * Kategori doğrulama şeması (şartname 18.5, 20.3).
 *
 * Kategori içeriği halka açık sitede iki dilde göründüğü için her iki dilde
 * ad zorunludur. Slug boş bırakılırsa o dilin adından üretilir; elle girilen
 * slug da aynı sadeleştirmeden geçer (şartname 20.4).
 */
const slugField = text(80);

export const categorySchema = z
  .object({
    nameTr: text(120).min(1, "Türkçe ad zorunludur."),
    nameEn: text(120).min(1, "İngilizce ad zorunludur."),
    slugTr: slugField,
    slugEn: slugField,
    parentId: z
      .union([z.uuid("Geçersiz ana kategori seçimi."), z.literal("")])
      .transform((value) => (value === "" ? null : value)),
    shortDescriptionTr: text(300),
    shortDescriptionEn: text(300),
    seoTitleTr: text(70),
    seoTitleEn: text(70),
    seoDescriptionTr: text(180),
    seoDescriptionEn: text(180),
    imageMediaId: optionalMediaId,
    isActive: z.boolean(),
    showOnHome: z.boolean(),
    sortOrder: sortOrderSchema,
  })
  .transform((data) => ({
    ...data,
    slugTr: slugify(data.slugTr === "" ? data.nameTr : data.slugTr),
    slugEn: slugify(data.slugEn === "" ? data.nameEn : data.slugEn),
  }))
  .refine((data) => data.slugTr !== "", {
    message: "Türkçe slug üretilemedi. Lütfen elle girin.",
    path: ["slugTr"],
  })
  .refine((data) => data.slugEn !== "", {
    message: "İngilizce slug üretilemedi. Lütfen elle girin.",
    path: ["slugEn"],
  });

export type CategoryInput = z.infer<typeof categorySchema>;
