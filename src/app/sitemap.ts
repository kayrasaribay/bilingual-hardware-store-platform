import type { MetadataRoute } from "next";

import { prisma } from "@/lib/db/client";
import { LOCALE_CODES, type LocaleCode } from "@/lib/i18n/locales";
import {
  aboutPath,
  brandsPath,
  bulkPurchasePath,
  catalogPath,
  categoryPath,
  contactPath,
  homePath,
  productPath,
} from "@/lib/routes";
import { absoluteUrl } from "@/server/seo/metadata";

/**
 * Dinamik sitemap (şartname 24.2).
 *
 * Kapsam: ana sayfa, sabit sayfalar, aktif kategoriler, yayındaki ürünler ve
 * marka sayfası. Taslak, pasif veya arşivlenmiş içerik eklenmez.
 *
 * Her adres iki dilde üretilir ve `alternates.languages` ile eşlenir.
 */
export const dynamic = "force-dynamic";

type Entry = MetadataRoute.Sitemap[number];

/** Bir sayfanın iki dildeki adresini tek girdi çiftine çevirir. */
function localizedEntries(
  pathFor: (locale: LocaleCode) => string,
  options: {
    lastModified?: Date;
    priority?: number;
    changeFrequency?: Entry["changeFrequency"];
  } = {},
): MetadataRoute.Sitemap {
  const languages = Object.fromEntries(
    LOCALE_CODES.map((locale) => [locale, absoluteUrl(pathFor(locale))]),
  );

  return LOCALE_CODES.map((locale) => ({
    url: absoluteUrl(pathFor(locale)),
    lastModified: options.lastModified,
    changeFrequency: options.changeFrequency,
    priority: options.priority,
    alternates: { languages },
  }));
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [categories, products] = await Promise.all([
    // Yalnızca aktif ve arşivlenmemiş kategoriler (şartname 24.2).
    prisma.category.findMany({
      where: { isActive: true, archivedAt: null },
      select: {
        updatedAt: true,
        translations: { select: { locale: true, slug: true } },
      },
      orderBy: { sortOrder: "asc" },
    }),
    // Yalnızca yayındaki ve aktif ürünler.
    prisma.product.findMany({
      where: {
        publicationStatus: "PUBLISHED",
        isActive: true,
        archivedAt: null,
        category: { isActive: true, archivedAt: null },
      },
      select: {
        updatedAt: true,
        translations: { select: { locale: true, slug: true } },
        category: { select: { translations: { select: { locale: true, slug: true } } } },
      },
      orderBy: { updatedAt: "desc" },
      take: 5000,
    }),
  ]);

  const slugOf = (items: { locale: string; slug: string }[], locale: LocaleCode) =>
    items.find((item) => item.locale === (locale === "tr" ? "TR" : "EN"))?.slug ?? "";

  const staticPages: MetadataRoute.Sitemap = [
    ...localizedEntries(homePath, { priority: 1, changeFrequency: "weekly" }),
    ...localizedEntries(catalogPath, { priority: 0.9, changeFrequency: "daily" }),
    ...localizedEntries(brandsPath, { priority: 0.6 }),
    ...localizedEntries(aboutPath, { priority: 0.5 }),
    ...localizedEntries(contactPath, { priority: 0.7 }),
    ...localizedEntries(bulkPurchasePath, { priority: 0.7 }),
  ];

  const categoryPages = categories.flatMap((category) =>
    localizedEntries((locale) => categoryPath(locale, slugOf(category.translations, locale)), {
      lastModified: category.updatedAt,
      priority: 0.8,
      changeFrequency: "weekly",
    }),
  );

  const productPages = products.flatMap((product) =>
    localizedEntries(
      (locale) =>
        productPath(
          locale,
          slugOf(product.category.translations, locale),
          slugOf(product.translations, locale),
        ),
      { lastModified: product.updatedAt, priority: 0.7, changeFrequency: "weekly" },
    ),
  );

  // Slug'ı eksik kalan kayıtlar bozuk adres üretmemek için elenir.
  return [...staticPages, ...categoryPages, ...productPages].filter(
    (entry) => !entry.url.includes("//", entry.url.indexOf("://") + 3) && !entry.url.endsWith("/"),
  );
}
