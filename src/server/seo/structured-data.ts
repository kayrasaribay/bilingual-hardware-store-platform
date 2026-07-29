import type { Locale } from "@/generated/prisma/client";
import type { LocaleCode } from "@/lib/i18n/locales";
import { catalogPath, homePath } from "@/lib/routes";
import { parseOpeningHours, WEEK_DAYS } from "@/server/settings/opening-hours";
import type { SiteSettingsView } from "@/server/settings/service";

import { absoluteUrl, mediaUrl, plainText } from "./metadata";

/**
 * Yapısal veri (şartname 24.4, 24.5).
 *
 * Kullanılan şemalar: LocalBusiness (işletme bilgileri), WebSite + SearchAction,
 * Product ve BreadcrumbList. Ürün şemasına fiyat veya teklif bilgisi
 * yazılmaz — sistemde fiyat yoktur (şartname 3.3, 24.4).
 *
 * Tüm değerler site ayarlarından ve içerikten gelir; kaynak koda işletmeye
 * özgü bilgi yazılmaz (şartname 48.3).
 */

export type JsonLd = Record<string, unknown>;

const DAY_NAMES: Record<(typeof WEEK_DAYS)[number], string> = {
  monday: "Monday",
  tuesday: "Tuesday",
  wednesday: "Wednesday",
  thursday: "Thursday",
  friday: "Friday",
  saturday: "Saturday",
  sunday: "Sunday",
};

/** İşletme şeması (şartname 24.4, 24.5). */
export function buildLocalBusiness(view: SiteSettingsView, locale: LocaleCode): JsonLd | null {
  const { settings } = view;

  if (settings.companyName.trim() === "") {
    return null;
  }

  const hours = parseOpeningHours(settings.openingHours);

  const openingHoursSpecification = WEEK_DAYS.filter((day) => {
    const value = hours[day];

    return !value.isClosed && value.open !== null && value.close !== null;
  }).map((day) => ({
    "@type": "OpeningHoursSpecification",
    dayOfWeek: `https://schema.org/${DAY_NAMES[day]}`,
    opens: hours[day].open,
    closes: hours[day].close,
  }));

  const logo = mediaUrl(settings.logoMediaId);

  return {
    "@context": "https://schema.org",
    // İşletme türü panelden yönetilir (şartname 18.8 SEO).
    "@type": settings.businessType?.trim() || "LocalBusiness",
    "@id": absoluteUrl(homePath(locale)),
    name: settings.companyName,
    url: absoluteUrl(homePath(locale)),
    ...(logo ? { logo, image: logo } : {}),
    ...(settings.phone ? { telephone: settings.phone } : {}),
    ...(settings.email ? { email: settings.email } : {}),
    ...(settings.address
      ? {
          address: {
            "@type": "PostalAddress",
            streetAddress: settings.address,
            ...(settings.primaryLocation ? { addressLocality: settings.primaryLocation } : {}),
          },
        }
      : {}),
    ...(settings.latitude !== null && settings.longitude !== null
      ? {
          geo: {
            "@type": "GeoCoordinates",
            latitude: Number(settings.latitude),
            longitude: Number(settings.longitude),
          },
        }
      : {}),
    ...(settings.serviceAreas.length > 0
      ? { areaServed: settings.serviceAreas.map((area) => ({ "@type": "Place", name: area })) }
      : {}),
    ...(openingHoursSpecification.length > 0 ? { openingHoursSpecification } : {}),
  };
}

/** Site araması (şartname 24.4 WebSite + SearchAction). */
export function buildWebSite(view: SiteSettingsView, locale: LocaleCode): JsonLd | null {
  if (view.settings.companyName.trim() === "") {
    return null;
  }

  const search = `${absoluteUrl(catalogPath(locale))}?arama={search_term_string}`;

  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: view.settings.companyName,
    url: absoluteUrl(homePath(locale)),
    potentialAction: {
      "@type": "SearchAction",
      target: { "@type": "EntryPoint", urlTemplate: search },
      "query-input": "required name=search_term_string",
    },
  };
}

export type ProductSchemaInput = {
  name: string;
  description: string | null;
  sku: string | null;
  brandName: string | null;
  categoryName: string | null;
  url: string;
  imageMediaIds: string[];
  stockStatus: Locale extends never ? never : string;
};

/**
 * Ürün şeması (şartname 24.4).
 * `offers` yazılmaz: sistemde fiyat bulunmadığı için uydurma teklif üretmek
 * şartname 24.4'e aykırı olurdu.
 */
export function buildProduct(input: ProductSchemaInput): JsonLd {
  const images = input.imageMediaIds
    .map((id) => mediaUrl(id))
    .filter((url): url is string => url !== undefined);

  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: input.name,
    url: input.url,
    ...(plainText(input.description, 500)
      ? { description: plainText(input.description, 500) }
      : {}),
    ...(input.sku ? { sku: input.sku } : {}),
    ...(input.brandName ? { brand: { "@type": "Brand", name: input.brandName } } : {}),
    ...(input.categoryName ? { category: input.categoryName } : {}),
    ...(images.length > 0 ? { image: images } : {}),
  };
}

/** Ekmek kırıntısı şeması (şartname 24.4, 8.4). */
export function buildBreadcrumb(items: { name: string; path: string }[]): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}
