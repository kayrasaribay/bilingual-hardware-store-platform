"use server";

import { revalidatePath } from "next/cache";
import type { z } from "zod";

import type { FormState } from "@/components/admin/form-section";
import { checkbox, text } from "@/lib/form-data";
import { toFieldErrors } from "@/lib/validation/field-errors";
import { requireAdmin } from "@/server/auth/session";
import { uploadImage } from "@/server/media/service";
import { WEEK_DAYS } from "@/server/settings/opening-hours";
import {
  companySettingsSchema,
  contactSettingsSchema,
  heroSettingsSchema,
  seoSettingsSchema,
  serviceAreaSettingsSchema,
  socialSettingsSchema,
  themeSettingsSchema,
  workingHoursSettingsSchema,
} from "@/server/settings/schemas";
import { formSettingsSchema } from "@/server/settings/form-schemas";
import { homepageFeaturesSchema, storePhotosSchema } from "@/server/homepage/schemas";
import { saveHomepageFeatures, saveStorePhotos } from "@/server/homepage/service";
import { whatsappSettingsSchema } from "@/server/settings/whatsapp-schemas";
import { updateSiteSettings, type SiteSettingsUpdate } from "@/server/settings/service";
import { RuleError } from "@/server/rule-error";

/**
 * Site ayarları sunucu eylemleri.
 *
 * Her eylem yetkilendirmeyi ayrıca doğrular (şartname 27.3), girdiyi mevcut
 * Zod şemasıyla kontrol eder ve kaydı servis katmanına devreder. Doğrulama
 * kuralları burada tekrarlanmaz.
 */

const SETTINGS_PATH = "/admin/settings";

/** Boş bırakılan sayısal alanlar null olur. */
function optionalNumber(formData: FormData, name: string): number | null {
  const raw = text(formData, name).trim().replace(",", ".");

  if (raw === "") {
    return null;
  }

  const parsed = Number(raw);

  return Number.isFinite(parsed) ? parsed : Number.NaN;
}

/** Her satırı ayrı değer kabul eden çok satırlı alanları listeye çevirir. */
function lines(formData: FormData, name: string): string[] {
  return text(formData, name)
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line !== "");
}

function optionalUuid(formData: FormData, name: string): string | null {
  const value = text(formData, name).trim();

  return value === "" ? null : value;
}

/** Şema hatasını forma uygun duruma çevirir. */
function invalid(issues: z.core.$ZodIssue[]): FormState {
  return {
    status: "error",
    message: "Gönderilen bilgilerde hata var. Lütfen işaretli alanları düzeltin.",
    fieldErrors: toFieldErrors(issues),
  };
}

async function save(update: SiteSettingsUpdate): Promise<FormState> {
  await updateSiteSettings(update);
  revalidatePath(SETTINGS_PATH);

  return { status: "success", message: "Kaydedildi." };
}

// --- Firma bilgileri ---------------------------------------------------------

export async function saveCompanySettings(
  _state: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireAdmin();

  const parsed = companySettingsSchema.safeParse({
    companyName: text(formData, "companyName"),
    companyShortName: text(formData, "companyShortName"),
    taxInfo: text(formData, "taxInfo"),
    shortDescriptionTr: text(formData, "shortDescriptionTr"),
    shortDescriptionEn: text(formData, "shortDescriptionEn"),
  });

  if (!parsed.success) {
    return invalid(parsed.error.issues);
  }

  return save({
    settings: {
      companyName: parsed.data.companyName,
      companyShortName: parsed.data.companyShortName,
      taxInfo: parsed.data.taxInfo,
    },
    tr: { shortDescription: parsed.data.shortDescriptionTr },
    en: { shortDescription: parsed.data.shortDescriptionEn },
  });
}

// --- İletişim ----------------------------------------------------------------

export async function saveContactSettings(
  _state: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireAdmin();

  const parsed = contactSettingsSchema.safeParse({
    phone: text(formData, "phone"),
    secondaryPhone: text(formData, "secondaryPhone"),
    whatsappNumber: text(formData, "whatsappNumber"),
    email: text(formData, "email"),
    notificationEmails: lines(formData, "notificationEmails"),
    address: text(formData, "address"),
    mapEmbedUrl: text(formData, "mapEmbedUrl"),
    mapPlaceUrl: text(formData, "mapPlaceUrl"),
    latitude: optionalNumber(formData, "latitude"),
    longitude: optionalNumber(formData, "longitude"),
  });

  if (!parsed.success) {
    return invalid(parsed.error.issues);
  }

  return save({ settings: parsed.data });
}

// --- Çalışma saatleri --------------------------------------------------------

export async function saveWorkingHoursSettings(
  _state: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireAdmin();

  const openingHours = Object.fromEntries(
    WEEK_DAYS.map((day) => {
      const isClosed = checkbox(formData, `${day}.isClosed`);
      const value = (name: string) => {
        const raw = text(formData, `${day}.${name}`).trim();
        return raw === "" ? null : raw;
      };

      return [
        day,
        {
          isClosed,
          open: isClosed ? null : value("open"),
          close: isClosed ? null : value("close"),
          breakStart: isClosed ? null : value("breakStart"),
          breakEnd: isClosed ? null : value("breakEnd"),
        },
      ];
    }),
  );

  const parsed = workingHoursSettingsSchema.safeParse({ openingHours });

  if (!parsed.success) {
    return invalid(parsed.error.issues);
  }

  return save({ settings: { openingHours: parsed.data.openingHours } });
}

// --- Hizmet bölgesi ----------------------------------------------------------

export async function saveServiceAreaSettings(
  _state: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireAdmin();

  const parsed = serviceAreaSettingsSchema.safeParse({
    primaryLocation: text(formData, "primaryLocation"),
    serviceAreas: lines(formData, "serviceAreas"),
    serviceAreaDescriptionTr: text(formData, "serviceAreaDescriptionTr"),
    serviceAreaDescriptionEn: text(formData, "serviceAreaDescriptionEn"),
  });

  if (!parsed.success) {
    return invalid(parsed.error.issues);
  }

  return save({
    settings: {
      primaryLocation: parsed.data.primaryLocation,
      serviceAreas: parsed.data.serviceAreas,
    },
    tr: { serviceAreaDescription: parsed.data.serviceAreaDescriptionTr },
    en: { serviceAreaDescription: parsed.data.serviceAreaDescriptionEn },
  });
}

// --- Sosyal medya ------------------------------------------------------------

/** Panelde üç adet ek bağlantı satırı bulunur; boş satırlar yok sayılır. */
const OTHER_LINK_SLOTS = [0, 1, 2];

export async function saveSocialSettings(
  _state: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireAdmin();

  const other = OTHER_LINK_SLOTS.map((index) => ({
    label: text(formData, `other.${index}.label`),
    url: text(formData, `other.${index}.url`),
  })).filter((link) => link.label.trim() !== "" || link.url.trim() !== "");

  const parsed = socialSettingsSchema.safeParse({
    socialLinks: {
      instagram: text(formData, "instagram"),
      facebook: text(formData, "facebook"),
      youtube: text(formData, "youtube"),
      linkedin: text(formData, "linkedin"),
      other,
    },
  });

  if (!parsed.success) {
    return invalid(parsed.error.issues);
  }

  return save({ settings: { socialLinks: parsed.data.socialLinks } });
}

// --- Tema --------------------------------------------------------------------

export async function saveThemeSettings(_state: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();

  const parsed = themeSettingsSchema.safeParse({
    primaryColor: text(formData, "primaryColor"),
    secondaryColor: text(formData, "secondaryColor"),
    logoVariant: text(formData, "logoVariant"),
    logoMediaId: optionalUuid(formData, "logoMediaId"),
    faviconMediaId: optionalUuid(formData, "faviconMediaId"),
    defaultProductImageMediaId: optionalUuid(formData, "defaultProductImageMediaId"),
  });

  if (!parsed.success) {
    return invalid(parsed.error.issues);
  }

  return save({ settings: parsed.data });
}

// --- SEO ---------------------------------------------------------------------

export async function saveSeoSettings(_state: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();

  const parsed = seoSettingsSchema.safeParse({
    defaultSeoTitleTr: text(formData, "defaultSeoTitleTr"),
    defaultSeoTitleEn: text(formData, "defaultSeoTitleEn"),
    defaultSeoDescriptionTr: text(formData, "defaultSeoDescriptionTr"),
    defaultSeoDescriptionEn: text(formData, "defaultSeoDescriptionEn"),
    businessType: text(formData, "businessType"),
    siteVerificationCodes: {
      google: text(formData, "verification.google"),
      bing: text(formData, "verification.bing"),
      yandex: text(formData, "verification.yandex"),
    },
    socialShareImageMediaId: optionalUuid(formData, "socialShareImageMediaId"),
  });

  if (!parsed.success) {
    return invalid(parsed.error.issues);
  }

  return save({
    settings: {
      businessType: parsed.data.businessType,
      siteVerificationCodes: parsed.data.siteVerificationCodes,
      socialShareImageMediaId: parsed.data.socialShareImageMediaId,
    },
    tr: {
      defaultSeoTitle: parsed.data.defaultSeoTitleTr,
      defaultSeoDescription: parsed.data.defaultSeoDescriptionTr,
    },
    en: {
      defaultSeoTitle: parsed.data.defaultSeoTitleEn,
      defaultSeoDescription: parsed.data.defaultSeoDescriptionEn,
    },
  });
}

// --- Ana sayfa tanıtım alanı -------------------------------------------------

export async function saveHeroSettings(_state: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();

  const parsed = heroSettingsSchema.safeParse({
    heroTitleTr: text(formData, "heroTitleTr"),
    heroTitleEn: text(formData, "heroTitleEn"),
    heroDescriptionTr: text(formData, "heroDescriptionTr"),
    heroDescriptionEn: text(formData, "heroDescriptionEn"),
    heroPrimaryButtonTextTr: text(formData, "heroPrimaryButtonTextTr"),
    heroPrimaryButtonTextEn: text(formData, "heroPrimaryButtonTextEn"),
    heroSecondaryButtonTextTr: text(formData, "heroSecondaryButtonTextTr"),
    heroSecondaryButtonTextEn: text(formData, "heroSecondaryButtonTextEn"),
    heroImageMediaId: text(formData, "heroImageMediaId"),
    heroImageAltTr: text(formData, "heroImageAltTr"),
    heroImageAltEn: text(formData, "heroImageAltEn"),
  });

  if (!parsed.success) {
    return invalid(parsed.error.issues);
  }

  return save({
    settings: { heroImageMediaId: parsed.data.heroImageMediaId },
    tr: {
      heroTitle: parsed.data.heroTitleTr,
      heroDescription: parsed.data.heroDescriptionTr,
      heroPrimaryButtonText: parsed.data.heroPrimaryButtonTextTr,
      heroSecondaryButtonText: parsed.data.heroSecondaryButtonTextTr,
      heroImageAlt: parsed.data.heroImageAltTr,
    },
    en: {
      heroTitle: parsed.data.heroTitleEn,
      heroDescription: parsed.data.heroDescriptionEn,
      heroPrimaryButtonText: parsed.data.heroPrimaryButtonTextEn,
      heroSecondaryButtonText: parsed.data.heroSecondaryButtonTextEn,
      heroImageAlt: parsed.data.heroImageAltEn,
    },
  });
}

// --- WhatsApp (şartname 12.5) ------------------------------------------------

export async function saveWhatsappSettings(
  _state: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireAdmin();

  const parsed = whatsappSettingsSchema.safeParse({
    productMessageTemplateTr: text(formData, "productMessageTemplateTr"),
    productMessageTemplateEn: text(formData, "productMessageTemplateEn"),
    includeProductUrl: checkbox(formData, "includeProductUrl"),
    includeSku: checkbox(formData, "includeSku"),
  });

  if (!parsed.success) {
    return invalid(parsed.error.issues);
  }

  return save({ settings: { whatsappSettings: parsed.data } });
}

// --- Ana sayfa içeriği (şartname 9.1, 9.6) -----------------------------------

/** Gizli alanda JSON olarak taşınan listeleri okur. */
function jsonList(formData: FormData, name: string): unknown[] {
  const raw = text(formData, name).trim();

  if (raw === "") {
    return [];
  }

  try {
    const parsed: unknown = JSON.parse(raw);

    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/** Form ve bildirim ayarları (şartname 18.8, 16.3, 16.5). */
export async function saveFormSettings(_state: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();

  const parsed = formSettingsSchema.safeParse({
    maxUploadMb: text(formData, "maxUploadMb"),
    maxFileCount: text(formData, "maxFileCount"),
    allowedFileTypes: formData
      .getAll("allowedFileTypes")
      .filter((value): value is string => typeof value === "string"),
    attachmentsEnabled: checkbox(formData, "attachmentsEnabled"),
    minimumSubmitSeconds: text(formData, "minimumSubmitSeconds"),
    maxSubmissionsPerHour: text(formData, "maxSubmissionsPerHour"),
    duplicateWindowMinutes: text(formData, "duplicateWindowMinutes"),
    privacyUrl: text(formData, "privacyUrl"),
    consentTextTr: text(formData, "consentTextTr"),
    consentTextEn: text(formData, "consentTextEn"),
  });

  if (!parsed.success) {
    return invalid(parsed.error.issues);
  }

  return save({ settings: { formSettings: parsed.data } });
}

export async function saveHomepageFeaturesAction(
  _state: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireAdmin();

  const parsed = homepageFeaturesSchema.safeParse({ features: jsonList(formData, "features") });

  if (!parsed.success) {
    return invalid(parsed.error.issues);
  }

  try {
    await saveHomepageFeatures(parsed.data);
  } catch (error) {
    if (error instanceof RuleError) {
      return { status: "error", message: error.message };
    }

    throw error;
  }

  revalidatePath(SETTINGS_PATH);

  return { status: "success", message: "Kaydedildi." };
}

export async function saveStorePhotosAction(
  _state: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireAdmin();

  const parsed = storePhotosSchema.safeParse({ photos: jsonList(formData, "photos") });

  if (!parsed.success) {
    return invalid(parsed.error.issues);
  }

  try {
    await saveStorePhotos(parsed.data);
  } catch (error) {
    if (error instanceof RuleError) {
      return { status: "error", message: error.message };
    }

    throw error;
  }

  revalidatePath(SETTINGS_PATH);

  return { status: "success", message: "Kaydedildi." };
}

// --- Görsel yükleme ----------------------------------------------------------

export type MediaUploadState = {
  status: "idle" | "success" | "error";
  message?: string;
  mediaId?: string;
};

/** Görsel yükler ve seçilebilmesi için yeni medya kimliğini döndürür. */
export async function uploadMediaAction(
  _state: MediaUploadState,
  formData: FormData,
): Promise<MediaUploadState> {
  await requireAdmin();

  const file = formData.get("file");

  if (!(file instanceof File)) {
    return { status: "error", message: "Dosya seçilmedi." };
  }

  const result = await uploadImage(file);

  if (!result.success) {
    return { status: "error", message: result.message };
  }

  revalidatePath(SETTINGS_PATH);

  return {
    status: "success",
    message: "Görsel yüklendi. Kaydetmeyi unutmayın.",
    mediaId: result.mediaAsset.id,
  };
}
