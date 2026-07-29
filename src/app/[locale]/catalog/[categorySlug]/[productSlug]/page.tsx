import { notFound, permanentRedirect } from "next/navigation";

import { StatusBadge } from "@/components/status-badge";
import { JsonLdScript } from "@/components/public/json-ld";
import { Breadcrumb } from "@/components/public/breadcrumb";
import { ProductGallery } from "@/components/public/product-gallery";
import { ProductInquiry } from "@/components/public/product-inquiry";
import { SiteShell } from "@/components/public/site-shell";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { isLocaleCode, otherLocale, toPrismaLocale } from "@/lib/i18n/locales";
import { catalogPath, categoryPath, homePath, productPath } from "@/lib/routes";
import { getPublicProduct } from "@/server/public/catalog";
import { resolveRedirect } from "@/server/redirects/service";
import { buildPublicMetadata } from "@/server/seo/metadata";
import { buildBreadcrumb, buildProduct } from "@/server/seo/structured-data";
import { parseWhatsappSettings } from "@/server/settings/whatsapp-schemas";
import { getSiteSettingsView } from "@/server/settings/service";
import { env } from "@/lib/env";

export const dynamic = "force-dynamic";

type PageParams = { locale: string; categorySlug: string; productSlug: string };

export async function generateMetadata({ params }: { params: Promise<PageParams> }) {
  const { locale, categorySlug, productSlug } = await params;

  if (!isLocaleCode(locale)) {
    return {};
  }

  const product = await getPublicProduct(toPrismaLocale(locale), categorySlug, productSlug);
  const other = otherLocale(locale);

  return buildPublicMetadata({
    locale,
    path: productPath(locale, categorySlug, productSlug),
    alternatePath: product?.alternate
      ? productPath(other, product.alternate.categorySlug, product.alternate.productSlug)
      : null,
    title: product?.seoTitle || product?.name,
    description: product?.seoDescription || product?.shortDescription,
    imageMediaId: product?.images[0]?.mediaAssetId,
    type: "article",
    // Adresi bulunamayan ürün indekslenmez.
    noIndex: product === null,
  });
}

/**
 * Ürün detay sayfası (şartname 11).
 * Fiyat, sepet ve puanlama bulunmaz (şartname 3.3).
 */
export default async function ProductPage({ params }: { params: Promise<PageParams> }) {
  const { locale, categorySlug, productSlug } = await params;

  if (!isLocaleCode(locale)) {
    notFound();
  }

  const product = await getPublicProduct(toPrismaLocale(locale), categorySlug, productSlug);

  if (!product) {
    // Slug değişmişse eski adres kalıcı olarak yenisine gider; yerine geçen
    // kayıt yoksa açıklayıcı 404 gösterilir (şartname 24.7).
    const destination = await resolveRedirect(productPath(locale, categorySlug, productSlug));

    if (destination !== null) {
      permanentRedirect(destination);
    }

    notFound();
  }

  const dictionary = getDictionary(locale);
  const { settings } = await getSiteSettingsView();
  const other = otherLocale(locale);
  const whatsapp = parseWhatsappSettings(settings.whatsappSettings);

  // Mesajdaki adres mutlak olmalıdır; origin ortam değişkeninden gelir.
  const absoluteProductUrl = `${env.APP_URL}${productPath(locale, product.categorySlug, product.slug)}`;

  const images =
    product.images.length > 0
      ? product.images
      : settings.defaultProductImageMediaId
        ? [{ mediaAssetId: settings.defaultProductImageMediaId, alt: product.name }]
        : [];

  const unitLabel =
    product.salesUnit === "OTHER"
      ? (product.customUnit ?? dictionary.unit.OTHER)
      : dictionary.unit[product.salesUnit];

  const facts = [
    product.brandName ? { label: dictionary.product.brand, value: product.brandName } : null,
    { label: dictionary.product.category, value: product.categoryName },
    product.sku ? { label: dictionary.product.sku, value: product.sku } : null,
    { label: dictionary.product.salesUnit, value: unitLabel },
  ].filter((fact): fact is { label: string; value: string } => fact !== null);

  return (
    <SiteShell
      locale={locale}
      alternatePath={
        product.alternate
          ? productPath(other, product.alternate.categorySlug, product.alternate.productSlug)
          : catalogPath(other)
      }
    >
      {/* Yapısal veri (şartname 24.4). Ürün şemasında fiyat bulunmaz. */}
      <JsonLdScript
        data={[
          buildProduct({
            name: product.name,
            description: product.shortDescription || product.description,
            sku: product.sku,
            brandName: product.brandName,
            categoryName: product.categoryName,
            url: absoluteProductUrl,
            imageMediaIds: images.map((image) => image.mediaAssetId),
            stockStatus: product.stockStatus,
          }),
          buildBreadcrumb([
            { name: dictionary.nav.home, path: homePath(locale) },
            { name: dictionary.catalog.title, path: catalogPath(locale) },
            {
              name: product.categoryName,
              path: categoryPath(locale, product.categorySlug),
            },
            {
              name: product.name,
              path: productPath(locale, product.categorySlug, product.slug),
            },
          ]),
        ]}
      />

      <Breadcrumb
        dictionary={dictionary}
        items={[
          { label: dictionary.nav.home, href: homePath(locale) },
          { label: dictionary.catalog.title, href: catalogPath(locale) },
          ...(product.parentCategoryName && product.parentCategorySlug
            ? [
                {
                  label: product.parentCategoryName,
                  href: categoryPath(locale, product.parentCategorySlug),
                },
              ]
            : []),
          { label: product.categoryName, href: categoryPath(locale, product.categorySlug) },
          { label: product.name },
        ]}
      />

      <div className="grid gap-8 md:grid-cols-2">
        <ProductGallery dictionary={dictionary} images={images} />

        <div className="space-y-4">
          <h1 className="text-2xl font-semibold">{product.name}</h1>

          <StatusBadge
            label={dictionary.stock[product.stockStatus]}
            tone={
              product.stockStatus === "IN_STOCK"
                ? "positive"
                : product.stockStatus === "LIMITED_STOCK"
                  ? "warning"
                  : product.stockStatus === "OUT_OF_STOCK"
                    ? "muted"
                    : "neutral"
            }
          />

          {product.shortDescription !== "" ? (
            <p className="text-foreground-muted">{product.shortDescription}</p>
          ) : null}

          <dl className="grid gap-x-4 gap-y-2 text-sm sm:grid-cols-2">
            {facts.map((fact) => (
              <div key={fact.label}>
                <dt className="text-foreground-muted">{fact.label}</dt>
                <dd className="font-medium">{fact.value}</dd>
              </div>
            ))}
          </dl>

          {/* Miktar ve yapılandırılmış WhatsApp talebi (şartname 11.6, 12). */}
          <ProductInquiry
            dictionary={dictionary}
            whatsappNumber={settings.whatsappNumber}
            phone={settings.phone}
            template={
              locale === "tr"
                ? whatsapp.productMessageTemplateTr
                : whatsapp.productMessageTemplateEn
            }
            includeProductUrl={whatsapp.includeProductUrl}
            includeSku={whatsapp.includeSku}
            productName={product.name}
            productUrl={absoluteProductUrl}
            sku={product.sku}
            salesUnit={product.salesUnit}
            unitLabel={unitLabel}
          />
        </div>
      </div>

      {product.description !== "" ? (
        <section className="mt-10">
          <h2 className="text-xl font-semibold">{dictionary.product.description}</h2>
          <p className="mt-2 whitespace-pre-line text-sm text-foreground-muted">
            {product.description}
          </p>
        </section>
      ) : null}

      {product.specifications.length > 0 ? (
        <section className="mt-10">
          <h2 className="text-xl font-semibold">{dictionary.product.specifications}</h2>
          <div className="mt-3 overflow-x-auto rounded-card border border-border">
            <table className="w-full text-left text-sm">
              <thead className="bg-surface-muted">
                <tr>
                  <th scope="col" className="px-3 py-2 font-medium">
                    {dictionary.product.specificationName}
                  </th>
                  <th scope="col" className="px-3 py-2 font-medium">
                    {dictionary.product.specificationValue}
                  </th>
                </tr>
              </thead>
              <tbody>
                {product.specifications.map((row) => (
                  <tr key={row.label} className="border-t border-border">
                    <td className="px-3 py-2">{row.label}</td>
                    <td className="px-3 py-2">{row.value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      {product.usageAreas.length > 0 ? (
        <section className="mt-10">
          <h2 className="text-xl font-semibold">{dictionary.product.usageAreas}</h2>
          <ul className="mt-2 list-inside list-disc text-sm text-foreground-muted">
            {product.usageAreas.map((area) => (
              <li key={area}>{area}</li>
            ))}
          </ul>
        </section>
      ) : null}
    </SiteShell>
  );
}
