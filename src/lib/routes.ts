import type { Locale } from "@/generated/prisma/client";

/**
 * Halka açık adres yapısı (şartname 7.1, 7.2).
 *
 * Adresler tek yerden üretilir. Slug değiştiğinde eski adresin hesaplanması
 * ve Aşama 7'de sayfaların bu yapıyı kullanması buna bağlıdır.
 */
const SEGMENTS: Record<Locale, { locale: string; products: string; brands: string }> = {
  TR: { locale: "tr", products: "urunler", brands: "markalar" },
  EN: { locale: "en", products: "products", brands: "brands" },
};

export function categoryPath(locale: Locale, categorySlug: string): string {
  const segments = SEGMENTS[locale];

  return `/${segments.locale}/${segments.products}/${categorySlug}`;
}

export function productPath(locale: Locale, categorySlug: string, productSlug: string): string {
  return `${categoryPath(locale, categorySlug)}/${productSlug}`;
}

export function brandsPath(locale: Locale): string {
  const segments = SEGMENTS[locale];

  return `/${segments.locale}/${segments.brands}`;
}
