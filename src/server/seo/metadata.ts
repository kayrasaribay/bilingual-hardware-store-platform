import type { Metadata } from "next";

import { env } from "@/lib/env";
import { LOCALE_CODES, otherLocale, type LocaleCode } from "@/lib/i18n/locales";
import { getSiteSettingsView } from "@/server/settings/service";

/**
 * Halka açık sayfa metadata'sı (şartname 24.1).
 *
 * Her sayfa benzersiz başlık, açıklama, canonical adres, dil alternatifleri ve
 * Open Graph verisi taşır. Değerler site ayarlarından ve içerikten gelir;
 * kaynak koda işletmeye özgü metin yazılmaz (şartname 48.3).
 */

/** Open Graph dil kodları. */
const OG_LOCALES: Record<LocaleCode, string> = { tr: "tr_TR", en: "en_US" };

export function absoluteUrl(path: string): string {
  return `${env.APP_URL.replace(/\/+$/, "")}${path}`;
}

/**
 * Kullanıcı veya yönetici girdisini metadata'ya uygun düz metne çevirir.
 *
 * Etiketler ve satır sonları temizlenir, uzunluk sınırlanır. React değerleri
 * zaten kaçırır; buradaki temizlik başlık/açıklamanın bozulmasını ve gereksiz
 * uzunluğu engeller (şartname 24.1).
 */
export function plainText(value: string | null | undefined, maxLength = 300): string | undefined {
  if (value === null || value === undefined) {
    return undefined;
  }

  const cleaned = value
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (cleaned === "") {
    return undefined;
  }

  return cleaned.length > maxLength ? `${cleaned.slice(0, maxLength - 1).trimEnd()}…` : cleaned;
}

/** Görsel kimliğinden mutlak adres üretir. */
export function mediaUrl(mediaId: string | null | undefined): string | undefined {
  return mediaId ? absoluteUrl(`/api/media/${mediaId}`) : undefined;
}

export type PublicMetadataInput = {
  locale: LocaleCode;
  /** Bu dildeki sayfanın adresi. */
  path: string;
  /** Diğer dildeki karşılığı; yoksa hreflang yalnızca bu dili gösterir. */
  alternatePath?: string | null;
  title?: string | null;
  description?: string | null;
  /** Sayfaya özel paylaşım görseli; yoksa site geneli görsel kullanılır. */
  imageMediaId?: string | null;
  /** Ürün sayfaları gibi içerik sayfalarında `article` kullanılabilir. */
  type?: "website" | "article";
  /** Taslak veya listelenmeyen sayfalarda indekslemeyi kapatır. */
  noIndex?: boolean;
};

/**
 * Sayfa metadata'sını üretir: canonical, hreflang (tr, en, x-default),
 * Open Graph ve Twitter kartı.
 */
export async function buildPublicMetadata(input: PublicMetadataInput): Promise<Metadata> {
  const { settings, tr, en } = await getSiteSettingsView();
  const translation = input.locale === "tr" ? tr : en;

  const siteName = settings.companyName.trim() === "" ? undefined : settings.companyName;
  const title =
    plainText(input.title, 120) ?? plainText(translation.defaultSeoTitle, 120) ?? siteName;
  const description =
    plainText(input.description, 300) ??
    plainText(translation.defaultSeoDescription, 300) ??
    plainText(translation.shortDescription, 300);

  const image = mediaUrl(input.imageMediaId) ?? mediaUrl(settings.socialShareImageMediaId);
  const canonical = absoluteUrl(input.path);

  // Dil alternatifleri (şartname 24.1). `x-default` ziyaretçinin dili
  // bilinmediğinde varsayılan dile işaret eder (şartname 7.1).
  const other = otherLocale(input.locale);
  const languages: Record<string, string> = { [input.locale]: canonical };

  if (input.alternatePath) {
    languages[other] = absoluteUrl(input.alternatePath);
  }

  const defaultPath =
    settings.defaultLocale === "TR"
      ? input.locale === "tr"
        ? input.path
        : input.alternatePath
      : input.locale === "en"
        ? input.path
        : input.alternatePath;

  if (defaultPath) {
    languages["x-default"] = absoluteUrl(defaultPath);
  }

  return {
    metadataBase: new URL(env.APP_URL),
    title,
    description,
    alternates: { canonical, languages },
    robots: input.noIndex ? { index: false, follow: false } : undefined,
    openGraph: {
      type: input.type ?? "website",
      url: canonical,
      title,
      description,
      siteName,
      locale: OG_LOCALES[input.locale],
      alternateLocale: input.alternatePath ? OG_LOCALES[other] : undefined,
      images: image ? [{ url: image }] : undefined,
    },
    twitter: {
      card: image ? "summary_large_image" : "summary",
      title,
      description,
      images: image ? [image] : undefined,
    },
  };
}

/** Arama motoru doğrulama kodları (şartname 18.8 SEO). */
export function verificationMetadata(codes: {
  google: string | null;
  bing: string | null;
  yandex: string | null;
}): Metadata["verification"] {
  const other: Record<string, string> = {};

  if (codes.bing) {
    other["msvalidate.01"] = codes.bing;
  }

  return {
    google: codes.google ?? undefined,
    yandex: codes.yandex ?? undefined,
    other: Object.keys(other).length > 0 ? other : undefined,
  };
}

export { LOCALE_CODES };
