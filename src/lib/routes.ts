import type { Locale } from "@/generated/prisma/client";

import { type LocaleCode } from "./i18n/locales";

/**
 * Halka açık adres yapısı (şartname 7.1, 7.2).
 *
 * Adresler tek yerden üretilir. Uygulamanın içindeki klasör adları dilden
 * bağımsızdır (`catalog`, `brands`, …); ziyaretçinin gördüğü segmentler
 * aşağıdaki tablodan gelir ve `next.config.ts` içindeki yönlendirmelerle
 * eşleştirilir.
 */
export const PUBLIC_SEGMENTS = {
  tr: {
    catalog: "urunler",
    brands: "markalar",
    about: "hakkimizda",
    contact: "iletisim",
    "bulk-purchase": "toplu-alim",
  },
  en: {
    catalog: "products",
    brands: "brands",
    about: "about",
    contact: "contact",
    "bulk-purchase": "bulk-purchase",
  },
} as const;

/** Uygulama içindeki klasör adları. */
export const INTERNAL_SEGMENTS = [
  "catalog",
  "brands",
  "about",
  "contact",
  "bulk-purchase",
] as const;

export type InternalSegment = (typeof INTERNAL_SEGMENTS)[number];

function localeCode(locale: Locale | LocaleCode): LocaleCode {
  return locale === "TR" || locale === "tr" ? "tr" : "en";
}

/**
 * Uygulama içi klasör adı kullanılan adresi herkese açık adrese çevirir
 * (şartname 7.2): `/tr/catalog/tesisat` → `/tr/urunler/tesisat`.
 *
 * Adres zaten herkese açık biçimdeyse veya tanınmıyorsa `null` döner; böylece
 * gereksiz yönlendirme üretilmez.
 */
export function publicPathFor(pathname: string): string | null {
  const segments = pathname.split("/").filter((part) => part !== "");
  const [locale, segment, ...rest] = segments;

  if (locale === undefined || (locale !== "tr" && locale !== "en") || segment === undefined) {
    return null;
  }

  if (!(INTERNAL_SEGMENTS as readonly string[]).includes(segment)) {
    return null;
  }

  const publicSegment = PUBLIC_SEGMENTS[locale][segment as InternalSegment];

  if (publicSegment === segment) {
    return null;
  }

  return `/${[locale, publicSegment, ...rest].join("/")}`;
}

export function homePath(locale: Locale | LocaleCode): string {
  return `/${localeCode(locale)}`;
}

export function sectionPath(locale: Locale | LocaleCode, segment: InternalSegment): string {
  const code = localeCode(locale);

  return `/${code}/${PUBLIC_SEGMENTS[code][segment]}`;
}

export function catalogPath(locale: Locale | LocaleCode): string {
  return sectionPath(locale, "catalog");
}

export function categoryPath(locale: Locale | LocaleCode, categorySlug: string): string {
  return `${catalogPath(locale)}/${categorySlug}`;
}

export function productPath(
  locale: Locale | LocaleCode,
  categorySlug: string,
  productSlug: string,
): string {
  return `${categoryPath(locale, categorySlug)}/${productSlug}`;
}

export function brandsPath(locale: Locale | LocaleCode): string {
  return sectionPath(locale, "brands");
}

export function aboutPath(locale: Locale | LocaleCode): string {
  return sectionPath(locale, "about");
}

export function contactPath(locale: Locale | LocaleCode): string {
  return sectionPath(locale, "contact");
}

/** Toplu alım formu sayfası (şartname 7.2, 16.1). */
export function bulkPurchasePath(locale: Locale | LocaleCode): string {
  return sectionPath(locale, "bulk-purchase");
}
