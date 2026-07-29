import type { Prisma, SiteSettings, SiteSettingsTranslation } from "@/generated/prisma/client";
import { prisma } from "@/lib/db/client";
import { recordAudit } from "@/server/audit/service";
import { requireAdmin } from "@/server/auth/session";

import { createDefaultOpeningHours, parseOpeningHours, type OpeningHours } from "./opening-hours";
import { socialLinksSchema, type SocialLinks } from "./schemas";

/**
 * Site ayarları servisi (şartname 18.8, 28.2).
 *
 * Kurulum başına tek bir ayar kaydı bulunur. Tüm işletme bilgileri buradan
 * okunur; hiçbir değer kaynak koda yazılmaz (şartname 48.3).
 */

export type SiteSettingsWithTranslations = SiteSettings & {
  translations: SiteSettingsTranslation[];
};

/** Dile göre çeviri kaydına kolay erişim için yardımcı görünüm. */
export type SiteSettingsView = {
  settings: SiteSettingsWithTranslations;
  openingHours: OpeningHours;
  socialLinks: SocialLinks;
  tr: SiteSettingsTranslation;
  en: SiteSettingsTranslation;
};

const EMPTY_SOCIAL_LINKS: SocialLinks = {
  instagram: null,
  facebook: null,
  youtube: null,
  linkedin: null,
  other: [],
};

/**
 * Ayar kaydını döndürür; yoksa boş varsayılanlarla oluşturur.
 * Halka açık sayfalar da bu fonksiyonu kullanır, bu yüzden yetki gerektirmez.
 */
export async function getSiteSettings(): Promise<SiteSettingsWithTranslations> {
  const existing = await prisma.siteSettings.findFirst({
    include: { translations: true },
    orderBy: { createdAt: "asc" },
  });

  if (existing) {
    return ensureTranslations(existing);
  }

  return prisma.siteSettings.create({
    data: {
      openingHours: createDefaultOpeningHours(),
      translations: { create: [{ locale: "TR" }, { locale: "EN" }] },
    },
    include: { translations: true },
  });
}

/** Ayarları okunması kolay bir görünüme dönüştürür. */
export async function getSiteSettingsView(): Promise<SiteSettingsView> {
  const settings = await getSiteSettings();
  const socialLinks = socialLinksSchema.safeParse(settings.socialLinks);

  return {
    settings,
    openingHours: parseOpeningHours(settings.openingHours),
    socialLinks: socialLinks.success ? socialLinks.data : EMPTY_SOCIAL_LINKS,
    tr: findTranslation(settings, "TR"),
    en: findTranslation(settings, "EN"),
  };
}

/**
 * Güncelleme girdisi "unchecked" tiptedir: medya alanları ilişki nesnesi yerine
 * doğrudan kimlik (`logoMediaId` gibi) ile yazılabilsin diye.
 */
export type SiteSettingsUpdate = {
  settings?: Prisma.SiteSettingsUncheckedUpdateInput;
  tr?: Prisma.SiteSettingsTranslationUncheckedUpdateInput;
  en?: Prisma.SiteSettingsTranslationUncheckedUpdateInput;
};

/**
 * Ayarları günceller. Her çağrıda yetkilendirme ayrıca doğrulanır (şartname 27.3).
 * Girdinin doğrulanması çağıran sunucu eyleminin sorumluluğundadır; buraya
 * yalnızca şemadan geçmiş değerler gönderilmelidir.
 */
export async function updateSiteSettings(update: SiteSettingsUpdate): Promise<void> {
  await requireAdmin();

  const current = await getSiteSettings();

  await prisma.$transaction(async (tx) => {
    if (update.settings) {
      await tx.siteSettings.update({ where: { id: current.id }, data: update.settings });
    }

    for (const locale of ["TR", "EN"] as const) {
      const data = locale === "TR" ? update.tr : update.en;

      if (!data) {
        continue;
      }

      await tx.siteSettingsTranslation.update({
        where: { siteSettingsId_locale: { siteSettingsId: current.id, locale } },
        data,
      });
    }
  });

  await recordAudit({
    action: "settings.update",
    entityType: "SiteSettings",
    entityId: current.id,
    // Hangi alan grubunun değiştiği kaydedilir; değerler temizlenerek yazılır.
    after: { settings: update.settings, tr: update.tr, en: update.en },
  });
}

/** Eski kayıtlarda eksik dil satırı varsa tamamlar. */
async function ensureTranslations(
  settings: SiteSettingsWithTranslations,
): Promise<SiteSettingsWithTranslations> {
  const missing = (["TR", "EN"] as const).filter(
    (locale) => !settings.translations.some((translation) => translation.locale === locale),
  );

  if (missing.length === 0) {
    return settings;
  }

  await prisma.siteSettingsTranslation.createMany({
    data: missing.map((locale) => ({ siteSettingsId: settings.id, locale })),
  });

  return prisma.siteSettings.findFirstOrThrow({
    where: { id: settings.id },
    include: { translations: true },
  });
}

function findTranslation(
  settings: SiteSettingsWithTranslations,
  locale: "TR" | "EN",
): SiteSettingsTranslation {
  const translation = settings.translations.find((item) => item.locale === locale);

  if (!translation) {
    throw new Error(`Site ayarlarında ${locale} çevirisi bulunamadı.`);
  }

  return translation;
}
