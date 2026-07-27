import { z } from "zod";

import { openingHoursSchema } from "./opening-hours";

/**
 * Site ayarları doğrulama şemaları (şartname 18.8, 30.1).
 * Ayarlar panelde gruplar halinde düzenlendiği için her grup ayrı şemaya sahiptir.
 */

/** Yalnızca güvenli protokollere izin verilir (şartname 30.1). */
const urlSchema = z
  .url("Geçerli bir bağlantı girin.")
  .refine(
    (value) => value.startsWith("https://") || value.startsWith("http://"),
    "Bağlantı http:// veya https:// ile başlamalıdır.",
  );

const optionalUrl = z.union([urlSchema, z.literal("")]).transform((v) => (v === "" ? null : v));

const text = (max: number) => z.string().trim().max(max, `En fazla ${max} karakter girilebilir.`);

const hexColorSchema = z
  .string()
  .trim()
  .regex(/^#[0-9a-fA-F]{6}$/, "Renk #1a2b3c biçiminde girilmelidir.");

/** Telefon numarası; kullanıcının yazdığı biçim korunur, yalnızca sadeleştirilir. */
const phoneSchema = z
  .string()
  .trim()
  .max(30, "Telefon numarası çok uzun.")
  .regex(/^[+()0-9\s-]*$/, "Telefon numarası yalnızca rakam ve + ( ) - karakterleri içerebilir.");

// --- Firma bilgileri ---------------------------------------------------------

export const companySettingsSchema = z.object({
  companyName: text(120).min(1, "Firma adı zorunludur."),
  companyShortName: text(60),
  /// Vergi dairesi, vergi numarası, ticaret sicil no gibi resmi bilgiler.
  taxInfo: text(300).transform((v) => (v === "" ? null : v)),
  shortDescriptionTr: text(300),
  shortDescriptionEn: text(300),
});

// --- İletişim ----------------------------------------------------------------

export const contactSettingsSchema = z.object({
  phone: phoneSchema,
  secondaryPhone: phoneSchema.transform((v) => (v === "" ? null : v)),
  whatsappNumber: phoneSchema,
  email: z.union([z.email("Geçerli bir e-posta adresi girin."), z.literal("")]),
  notificationEmails: z
    .array(z.email("Bildirim adreslerinden biri geçersiz."))
    .max(10, "En fazla 10 bildirim adresi eklenebilir."),
  address: text(400),
  mapEmbedUrl: optionalUrl,
  mapPlaceUrl: optionalUrl,
  latitude: z.number().min(-90).max(90).nullable(),
  longitude: z.number().min(-180).max(180).nullable(),
});

// --- Çalışma saatleri --------------------------------------------------------

export const workingHoursSettingsSchema = z.object({
  openingHours: openingHoursSchema,
});

// --- Hizmet bölgesi ----------------------------------------------------------

export const serviceAreaSettingsSchema = z.object({
  primaryLocation: text(120),
  serviceAreas: z.array(text(120).min(1)).max(30, "En fazla 30 hizmet bölgesi eklenebilir."),
  serviceAreaDescriptionTr: text(500),
  serviceAreaDescriptionEn: text(500),
});

// --- Sosyal medya ------------------------------------------------------------

export const socialLinksSchema = z.object({
  instagram: optionalUrl,
  facebook: optionalUrl,
  youtube: optionalUrl,
  linkedin: optionalUrl,
  other: z
    .array(z.object({ label: text(40).min(1, "Bağlantı adı zorunludur."), url: urlSchema }))
    .max(5, "En fazla 5 ek bağlantı eklenebilir."),
});

export const socialSettingsSchema = z.object({ socialLinks: socialLinksSchema });

// --- Tema --------------------------------------------------------------------

export const themeSettingsSchema = z.object({
  primaryColor: hexColorSchema,
  secondaryColor: hexColorSchema,
  /// Yüklenen logonun açık mı koyu mu olduğu (şartname 18.8 Tema).
  logoVariant: z.enum(["LIGHT", "DARK"], { message: "Logo türü açık veya koyu olmalıdır." }),
  logoMediaId: z.uuid().nullable(),
  faviconMediaId: z.uuid().nullable(),
  defaultProductImageMediaId: z.uuid().nullable(),
});

// --- SEO ---------------------------------------------------------------------

/**
 * Yapısal veride kullanılabilecek işletme türleri (schema.org).
 * Liste veritabanı enum'u değildir; yeni tür eklemek migration gerektirmez.
 */
export const BUSINESS_TYPES = [
  "HardwareStore",
  "HomeGoodsStore",
  "GardenStore",
  "ElectronicsStore",
  "FurnitureStore",
  "Store",
] as const;

export const siteVerificationCodesSchema = z.object({
  google: text(120).transform((v) => (v === "" ? null : v)),
  bing: text(120).transform((v) => (v === "" ? null : v)),
  yandex: text(120).transform((v) => (v === "" ? null : v)),
});

export const seoSettingsSchema = z.object({
  defaultSeoTitleTr: text(70),
  defaultSeoTitleEn: text(70),
  defaultSeoDescriptionTr: text(180),
  defaultSeoDescriptionEn: text(180),
  businessType: z
    .union([z.enum(BUSINESS_TYPES), z.literal("")])
    .transform((v) => (v === "" ? null : v)),
  siteVerificationCodes: siteVerificationCodesSchema,
  socialShareImageMediaId: z.uuid().nullable(),
});

// --- Ana sayfa tanıtım alanı (şartname 9.2) ----------------------------------

export const heroSettingsSchema = z.object({
  heroTitleTr: text(120),
  heroTitleEn: text(120),
  heroDescriptionTr: text(300),
  heroDescriptionEn: text(300),
  heroPrimaryButtonTextTr: text(40),
  heroPrimaryButtonTextEn: text(40),
  heroSecondaryButtonTextTr: text(40),
  heroSecondaryButtonTextEn: text(40),
});

export type CompanySettingsInput = z.infer<typeof companySettingsSchema>;
export type ContactSettingsInput = z.infer<typeof contactSettingsSchema>;
export type WorkingHoursSettingsInput = z.infer<typeof workingHoursSettingsSchema>;
export type ServiceAreaSettingsInput = z.infer<typeof serviceAreaSettingsSchema>;
export type SocialSettingsInput = z.infer<typeof socialSettingsSchema>;
export type ThemeSettingsInput = z.infer<typeof themeSettingsSchema>;
export type SeoSettingsInput = z.infer<typeof seoSettingsSchema>;
export type HeroSettingsInput = z.infer<typeof heroSettingsSchema>;
export type SocialLinks = z.infer<typeof socialLinksSchema>;
export type SiteVerificationCodes = z.infer<typeof siteVerificationCodesSchema>;
