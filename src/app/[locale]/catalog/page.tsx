import { notFound } from "next/navigation";

import { CatalogView } from "@/components/public/catalog-view";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { isLocaleCode, otherLocale } from "@/lib/i18n/locales";
import { catalogPath } from "@/lib/routes";
import { buildPublicMetadata } from "@/server/seo/metadata";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;

  if (!isLocaleCode(locale)) {
    return {};
  }

  return buildPublicMetadata({
    locale,
    path: catalogPath(locale),
    alternatePath: catalogPath(otherLocale(locale)),
    title: getDictionary(locale).catalog.title,
  });
}

export default async function CatalogPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ locale }, search] = await Promise.all([params, searchParams]);

  if (!isLocaleCode(locale)) {
    notFound();
  }

  return (
    <CatalogView
      locale={locale}
      searchParams={search}
      alternatePath={catalogPath(otherLocale(locale))}
    />
  );
}
