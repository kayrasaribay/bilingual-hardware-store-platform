import { notFound } from "next/navigation";

import { CatalogView } from "@/components/public/catalog-view";
import { isLocaleCode, otherLocale } from "@/lib/i18n/locales";
import { catalogPath } from "@/lib/routes";

export const dynamic = "force-dynamic";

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
