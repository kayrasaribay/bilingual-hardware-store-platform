import { notFound } from "next/navigation";

import { CatalogView } from "@/components/public/catalog-view";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { isLocaleCode, otherLocale, toPrismaLocale } from "@/lib/i18n/locales";
import { catalogPath, categoryPath } from "@/lib/routes";
import { findCategoryBySlug } from "@/server/public/catalog";

export const dynamic = "force-dynamic";

/** Kategori adresi (şartname 7.2): `/tr/urunler/[kategori-slug]`. */
export default async function CategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; categorySlug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ locale, categorySlug }, search] = await Promise.all([params, searchParams]);

  if (!isLocaleCode(locale)) {
    notFound();
  }

  const category = await findCategoryBySlug(toPrismaLocale(locale), categorySlug);

  if (!category) {
    notFound();
  }

  const dictionary = getDictionary(locale);
  const other = otherLocale(locale);

  return (
    <CatalogView
      locale={locale}
      searchParams={search}
      categorySlug={category.slug}
      title={category.name}
      basePath={categoryPath(locale, category.slug)}
      extraBreadcrumbs={[{ label: category.name }]}
      // Dil değiştirildiğinde aynı kategorinin diğer dildeki sayfası açılır
      // (şartname 20.5).
      alternatePath={
        category.alternateSlug ? categoryPath(other, category.alternateSlug) : catalogPath(other)
      }
    />
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; categorySlug: string }>;
}) {
  const { locale, categorySlug } = await params;

  if (!isLocaleCode(locale)) {
    return {};
  }

  const category = await findCategoryBySlug(toPrismaLocale(locale), categorySlug);

  return { title: category?.name ?? getDictionary(locale).catalog.title };
}
