import Image from "next/image";
import { notFound } from "next/navigation";

import { Breadcrumb } from "@/components/public/breadcrumb";
import { SiteShell } from "@/components/public/site-shell";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { buildPublicMetadata } from "@/server/seo/metadata";
import { isLocaleCode, otherLocale, toPrismaLocale } from "@/lib/i18n/locales";
import { brandsPath, catalogPath, homePath } from "@/lib/routes";
import { getPublicBrands } from "@/server/public/catalog";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;

  if (!isLocaleCode(locale)) {
    return {};
  }

  return buildPublicMetadata({
    locale,
    path: brandsPath(locale),
    alternatePath: brandsPath(otherLocale(locale)),
    title: getDictionary(locale).brands.title,
    description: getDictionary(locale).brands.intro,
  });
}

/** Markalar sayfası (şartname 13). */
export default async function BrandsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;

  if (!isLocaleCode(locale)) {
    notFound();
  }

  const dictionary = getDictionary(locale);
  const brands = await getPublicBrands(toPrismaLocale(locale));

  return (
    <SiteShell locale={locale} alternatePath={brandsPath(otherLocale(locale))}>
      <Breadcrumb
        dictionary={dictionary}
        items={[
          { label: dictionary.nav.home, href: homePath(locale) },
          { label: dictionary.brands.title },
        ]}
      />

      <h1 className="text-2xl font-semibold">{dictionary.brands.title}</h1>
      <p className="mt-2 text-sm text-foreground-muted">{dictionary.brands.intro}</p>

      {brands.length === 0 ? (
        <p className="mt-6 rounded-card border border-dashed border-border p-8 text-center text-sm text-foreground-muted">
          {dictionary.brands.empty}
        </p>
      ) : (
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {brands.map((brand) => (
            <li
              key={brand.id}
              className="flex flex-col gap-3 rounded-card border border-border bg-surface p-4"
            >
              <div className="flex h-16 items-center justify-center">
                {brand.logoMediaId ? (
                  /* Görseller kimliğe göre sunulur; depolama anahtarı dışarı
                     verilmez (şartname 16.3, 23.3). */
                  <Image
                    src={`/api/media/${brand.logoMediaId}`}
                    alt={brand.name}
                    width={200}
                    height={64}
                    loading="lazy"
                    className="max-h-full max-w-full object-contain"
                  />
                ) : (
                  <span className="text-base font-medium">{brand.name}</span>
                )}
              </div>

              <h2 className="text-sm font-medium">{brand.name}</h2>

              {brand.description !== "" ? (
                <p className="text-sm text-foreground-muted">{brand.description}</p>
              ) : null}

              <div className="mt-auto flex flex-wrap gap-3 text-sm">
                <a
                  href={`${catalogPath(locale)}?marka=${encodeURIComponent(brand.slug)}`}
                  className="underline"
                >
                  {dictionary.catalog.title}
                </a>
                {brand.websiteUrl ? (
                  <a
                    href={brand.websiteUrl}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="underline"
                  >
                    {dictionary.brands.website}
                  </a>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      )}
    </SiteShell>
  );
}
