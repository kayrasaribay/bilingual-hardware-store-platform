import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";

import { JsonLdScript } from "@/components/public/json-ld";
import { ProductCard } from "@/components/public/product-card";
import { SiteShell, whatsappLink } from "@/components/public/site-shell";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { isLocaleCode, otherLocale, toPrismaLocale } from "@/lib/i18n/locales";
import { brandsPath, catalogPath, categoryPath, contactPath, homePath } from "@/lib/routes";
import { getPublicHomepageFeatures, getPublicStorePhotos } from "@/server/homepage/service";
import { getFeaturedProducts, getHomeCategories, getPublicBrands } from "@/server/public/catalog";
import { getSiteSettingsView } from "@/server/settings/service";
import { buildPublicMetadata } from "@/server/seo/metadata";
import { buildLocalBusiness, buildWebSite } from "@/server/seo/structured-data";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;

  if (!isLocaleCode(locale)) {
    return {};
  }

  const { tr, en } = await getSiteSettingsView();
  const translation = locale === "tr" ? tr : en;

  return buildPublicMetadata({
    locale,
    path: homePath(locale),
    alternatePath: homePath(otherLocale(locale)),
    title: translation.defaultSeoTitle || translation.heroTitle || undefined,
    description: translation.defaultSeoDescription || translation.heroDescription || undefined,
  });
}

/**
 * Ana sayfa (şartname 9).
 *
 * Bölüm sırası şartname 9.1'i izler. Tüm bölümlerin içeriği yönetim
 * panelinden gelir; içeriği boş olan bölüm sitede hiç gösterilmez.
 */
export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;

  if (!isLocaleCode(locale)) {
    notFound();
  }

  const dictionary = getDictionary(locale);
  const prismaLocale = toPrismaLocale(locale);

  const [settingsView, categories, featured, brands, highlights, photos] = await Promise.all([
    getSiteSettingsView(),
    getHomeCategories(prismaLocale),
    getFeaturedProducts(prismaLocale),
    getPublicBrands(prismaLocale, true),
    getPublicHomepageFeatures(prismaLocale),
    getPublicStorePhotos(prismaLocale),
  ]);

  const { settings, tr, en } = settingsView;
  const translation = locale === "tr" ? tr : en;
  const whatsappUrl = whatsappLink(settings.whatsappNumber);

  return (
    <SiteShell locale={locale} alternatePath={homePath(otherLocale(locale))}>
      {/* Yapısal veri (şartname 24.4, 24.5). Değerler site ayarlarından gelir. */}
      <JsonLdScript
        data={[buildLocalBusiness(settingsView, locale), buildWebSite(settingsView, locale)]}
      />

      {/* Ana tanıtım alanı (şartname 9.2) */}
      <section className="grid items-center gap-6 rounded-card border border-border bg-surface p-6 md:p-10 lg:grid-cols-2">
        <div>
          <h1 className="text-2xl font-semibold md:text-3xl">
            {translation.heroTitle || settings.companyName}
          </h1>
          {translation.heroDescription !== "" ? (
            <p className="mt-3 max-w-2xl text-foreground-muted">{translation.heroDescription}</p>
          ) : null}

          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              href={catalogPath(locale)}
              className="rounded bg-accent px-4 py-2 text-sm text-accent-foreground"
            >
              {translation.heroPrimaryButtonText || dictionary.actions.browseProducts}
            </Link>

            {whatsappUrl ? (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noreferrer noopener"
                className="rounded border border-border px-4 py-2 text-sm"
              >
                {translation.heroSecondaryButtonText || dictionary.actions.contactWhatsapp}
              </a>
            ) : null}
          </div>
        </div>

        {/* Görsel yoksa metin tek sütunda kalır; boş kutu gösterilmez.
            Sabit oran ve boyut, yüklenirken sayfanın kaymasını engeller. */}
        {settings.heroImageMediaId ? (
          /* Ana sayfanın ilk görünüm görselidir; öncelikli yüklenir
             (şartname 26.1). Sabit oran sayfa kaymasını engeller. */
          <Image
            src={`/api/media/${settings.heroImageMediaId}`}
            alt={translation.heroImageAlt}
            width={1200}
            height={800}
            priority
            sizes="(min-width: 1024px) 50vw, 100vw"
            className="aspect-[3/2] w-full rounded-card border border-border object-cover"
          />
        ) : null}
      </section>

      {/* Kategoriler (şartname 9.3) */}
      {categories.length > 0 ? (
        <section className="mt-10">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-semibold">{dictionary.home.categoriesTitle}</h2>
            <Link href={catalogPath(locale)} className="text-sm underline">
              {dictionary.actions.allCategories}
            </Link>
          </div>

          <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {categories.map((category) => (
              <li key={category.id}>
                <Link
                  href={categoryPath(locale, category.slug)}
                  className="flex h-full flex-col rounded-card border border-border bg-surface hover:border-accent"
                >
                  <div className="relative flex aspect-video items-center justify-center overflow-hidden rounded-t-card bg-surface-muted">
                    {category.imageMediaId ? (
                      <Image
                        src={`/api/media/${category.imageMediaId}`}
                        alt=""
                        fill
                        sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
                        className="object-cover"
                      />
                    ) : null}
                  </div>
                  <div className="p-3">
                    <h3 className="text-sm font-medium">{category.name}</h3>
                    {category.shortDescription !== "" ? (
                      <p className="mt-1 text-xs text-foreground-muted">
                        {category.shortDescription}
                      </p>
                    ) : null}
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {/* Öne çıkan ürünler (şartname 9.4) */}
      {featured.length > 0 ? (
        <section className="mt-10">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-semibold">{dictionary.home.featuredTitle}</h2>
            <Link href={catalogPath(locale)} className="text-sm underline">
              {dictionary.actions.allProducts}
            </Link>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {featured.map((product) => (
              <ProductCard
                key={product.id}
                locale={locale}
                dictionary={dictionary}
                product={product}
                defaultImageMediaId={settings.defaultProductImageMediaId}
              />
            ))}
          </div>
        </section>
      ) : null}

      {/* Markalar (şartname 9.5): yalnızca aktif ve logosu olanlar */}
      {brands.length > 0 ? (
        <section className="mt-10">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-semibold">{dictionary.home.brandsTitle}</h2>
            <Link href={brandsPath(locale)} className="text-sm underline">
              {dictionary.brands.title}
            </Link>
          </div>

          <ul className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {brands.map((brand) => (
              <li
                key={brand.id}
                className="flex h-20 items-center justify-center rounded-card border border-border bg-surface p-3"
              >
                <Image
                  src={`/api/media/${brand.logoMediaId}`}
                  alt={brand.name}
                  width={160}
                  height={56}
                  loading="lazy"
                  className="max-h-full max-w-full object-contain"
                />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {/* Neden bizi tercih etmelisiniz (şartname 9.1) */}
      {highlights.length > 0 ? (
        <section className="mt-10">
          <h2 className="text-xl font-semibold">{dictionary.home.featuresTitle}</h2>

          <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {highlights.map((feature) => (
              <li
                key={feature.id}
                className="flex gap-3 rounded-card border border-border bg-surface p-4"
              >
                {feature.iconMediaId ? (
                  <Image
                    src={`/api/media/${feature.iconMediaId}`}
                    alt=""
                    width={40}
                    height={40}
                    loading="lazy"
                    className="size-10 shrink-0 object-contain"
                  />
                ) : null}

                <div className="min-w-0">
                  <h3 className="text-sm font-medium">{feature.title}</h3>
                  {feature.description !== "" ? (
                    <p className="mt-1 text-sm text-foreground-muted">{feature.description}</p>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {/* Mağaza fotoğrafları (şartname 9.6) */}
      {photos.length > 0 ? (
        <section className="mt-10">
          <h2 className="text-xl font-semibold">{dictionary.home.galleryTitle}</h2>

          <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {photos.map((photo) => (
              <li key={photo.id}>
                <Image
                  src={`/api/media/${photo.mediaAssetId}`}
                  alt={photo.alt}
                  width={600}
                  height={450}
                  loading="lazy"
                  sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
                  className="aspect-[4/3] w-full rounded-card border border-border object-cover"
                />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {/* Hizmet bölgesi (şartname 9.1) */}
      {settings.primaryLocation !== "" || settings.serviceAreas.length > 0 ? (
        <section className="mt-10 rounded-card border border-border bg-surface p-6">
          <h2 className="text-xl font-semibold">{dictionary.home.serviceAreaTitle}</h2>
          {translation.serviceAreaDescription !== "" ? (
            <p className="mt-2 text-sm text-foreground-muted">
              {translation.serviceAreaDescription}
            </p>
          ) : null}
          {settings.serviceAreas.length > 0 ? (
            <ul className="mt-3 flex flex-wrap gap-2">
              {settings.serviceAreas.map((area) => (
                <li
                  key={area}
                  className="rounded-full border border-border px-3 py-1 text-sm text-foreground-muted"
                >
                  {area}
                </li>
              ))}
            </ul>
          ) : null}
        </section>
      ) : null}

      {/* İletişim çağrısı (şartname 9.1) */}
      <section className="mt-10 rounded-card border border-border bg-surface p-6 text-center">
        <h2 className="text-xl font-semibold">{dictionary.home.contactCtaTitle}</h2>
        <p className="mt-2 text-sm text-foreground-muted">{dictionary.home.contactCtaText}</p>
        <Link
          href={contactPath(locale)}
          className="mt-4 inline-block rounded bg-accent px-4 py-2 text-sm text-accent-foreground"
        >
          {dictionary.nav.contact}
        </Link>
      </section>
    </SiteShell>
  );
}
