import { z } from "zod";

import { text } from "@/lib/validation/fields";
import { findUnknownVariables, findMissingRequiredVariables } from "@/lib/whatsapp";
import { DEFAULT_PRODUCT_TEMPLATE_EN, DEFAULT_PRODUCT_TEMPLATE_TR } from "@/lib/whatsapp";

/**
 * WhatsApp ayarları (şartname 12.5, 18.8 WhatsApp).
 *
 * Numara iletişim ayarlarında tutulur; burada yalnızca mesaj şablonları ve
 * ekleme seçenekleri bulunur. Şablonlar `SiteSettings.whatsappSettings`
 * JSON alanında saklandığı için yeni veritabanı sütunu gerekmez.
 */
const templateField = (max: number) =>
  text(max).superRefine((value, ctx) => {
    const unknown = findUnknownVariables(value);

    if (unknown.length > 0) {
      ctx.addIssue({
        code: "custom",
        message: `Tanınmayan değişken: ${unknown.map((name) => `{{${name}}}`).join(", ")}`,
      });
    }

    const missing = findMissingRequiredVariables(value);

    if (value !== "" && missing.length > 0) {
      ctx.addIssue({
        code: "custom",
        message: `Şablonda bulunması gereken değişken eksik: ${missing
          .map((name) => `{{${name}}}`)
          .join(", ")}`,
      });
    }
  });

export const whatsappSettingsSchema = z.object({
  productMessageTemplateTr: templateField(500),
  productMessageTemplateEn: templateField(500),
  includeProductUrl: z.boolean(),
  includeSku: z.boolean(),
});

export type WhatsappSettings = z.infer<typeof whatsappSettingsSchema>;

export const DEFAULT_WHATSAPP_SETTINGS: WhatsappSettings = {
  productMessageTemplateTr: DEFAULT_PRODUCT_TEMPLATE_TR,
  productMessageTemplateEn: DEFAULT_PRODUCT_TEMPLATE_EN,
  includeProductUrl: true,
  includeSku: true,
};

/**
 * Kaydedilmiş ayarları okur; eksik veya bozuk kayıtta şartnamedeki varsayılan
 * şablonlar kullanılır.
 */
export function parseWhatsappSettings(value: unknown): WhatsappSettings {
  const parsed = whatsappSettingsSchema.safeParse(value);

  if (!parsed.success) {
    return DEFAULT_WHATSAPP_SETTINGS;
  }

  return {
    ...parsed.data,
    productMessageTemplateTr: parsed.data.productMessageTemplateTr || DEFAULT_PRODUCT_TEMPLATE_TR,
    productMessageTemplateEn: parsed.data.productMessageTemplateEn || DEFAULT_PRODUCT_TEMPLATE_EN,
  };
}
