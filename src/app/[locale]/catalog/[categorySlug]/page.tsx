import { notFound, permanentRedirect } from "next/navigation";

import { CatalogView } from "@/components/public/catalog-view";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { isLocaleCode, otherLocale, toPrismaLocale } from "@/lib/i18n/locales";
import { catalogPath, categoryPath } from "@/lib/routes";
import { findCategoryBySlug } from "@/server/public/catalog";
import { resolveRedirect } from "@/server/redirects/service";
import { buildPublicMetadata } from "@/server/seo/metadata";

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
    // Slug değişmişse eski adres kalıcı olarak yenisine gider (şartname 24.7).
    const destination = await resolveRedirect(categoryPath(locale, categorySlug));

    if (destination !== null) {
      permanentRedirect(destination);
    }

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
  const other = otherLocale(locale);

  return buildPublicMetadata({
    locale,
    path: categoryPath(locale, categorySlug),
    alternatePath: category?.alternateSlug ? categoryPath(other, category.alternateSlug) : null,
    title: category?.seoTitle || category?.name || getDictionary(locale).catalog.title,
    description: category?.seoDescription || category?.shortDescription,
    imageMediaId: category?.imageMediaId,
  });
}
