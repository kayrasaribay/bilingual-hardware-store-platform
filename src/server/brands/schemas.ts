import { z } from "zod";

import { slugify } from "@/lib/slug";
import { optionalMediaId, optionalUrl, sortOrderSchema, text } from "@/lib/validation/fields";

/**
 * Marka doğrulama şeması (şartname 13.2, 18.6).
 *
 * Marka adı çevrilmez; yalnızca kısa açıklama iki dilde tutulur. Slug boş
 * bırakılırsa addan üretilir.
 */
export const brandSchema = z
  .object({
    name: text(120).min(1, "Marka adı zorunludur."),
    slug: text(80),
    websiteUrl: optionalUrl,
    descriptionTr: text(500),
    descriptionEn: text(500),
    logoMediaId: optionalMediaId,
    isActive: z.boolean(),
    sortOrder: sortOrderSchema,
  })
  .transform((data) => ({
    ...data,
    slug: slugify(data.slug === "" ? data.name : data.slug),
  }))
  .refine((data) => data.slug !== "", {
    message: "Slug üretilemedi. Lütfen elle girin.",
    path: ["slug"],
  });

export type BrandInput = z.infer<typeof brandSchema>;
