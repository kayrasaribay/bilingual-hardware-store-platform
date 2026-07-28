import { Pagination } from "@/components/pagination";
import { Breadcrumb } from "@/components/public/breadcrumb";
import { CatalogFilters } from "@/components/public/catalog-filters";
import { ProductCard } from "@/components/public/product-card";
import { SiteShell } from "@/components/public/site-shell";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { toPrismaLocale, type LocaleCode } from "@/lib/i18n/locales";
import { catalogPath, homePath } from "@/lib/routes";
import { STOCK_STATUSES } from "@/server/products/schemas";
import {
  CATALOG_SORTS,
  getPublicBrands,
  getPublicCategoryTree,
  listCatalogProducts,
  type CatalogQuery,
  type CatalogSort,
} from "@/server/public/catalog";
import { getSiteSettingsView } from "@/server/settings/service";

type SearchParams = Record<string, string | string[] | undefined>;

const FILTER_KEYS = ["arama", "kategori", "alt-kategori", "marka", "stok", "sirala"] as const;

function single(params: SearchParams, key: string): string {
  const value = params[key];

  return typeof value === "string" ? value.trim() : "";
}

/** Adres satırındaki değer yalnızca bilinen seçeneklerden biriyse kabul edilir. */
function oneOf<T extends string>(value: string, allowed: readonly T[]): T | null {
  return (allowed as readonly string[]).includes(value) ? (value as T) : null;
}

function readQuery(params: SearchParams, locale: LocaleCode): CatalogQuery {
  const page = Number.parseInt(single(params, "sayfa"), 10);

  return {
    locale: toPrismaLocale(locale),
    search: single(params, "arama"),
    categorySlug: single(params, "kategori") || null,
    subcategorySlug: single(params, "alt-kategori") || null,
    brandSlug: single(params, "marka") || null,
    stockStatus: oneOf(single(params, "stok"), STOCK_STATUSES),
    sort: oneOf<CatalogSort>(single(params, "sirala"), CATALOG_SORTS) ?? "varsayilan",
    page: Number.isFinite(page) && page > 0 ? page : 1,
  };
}

/** Sayfalama ve dil bağlantıları mevcut filtreleri korur (şartname 10.6). */
function buildQueryString(params: SearchParams, page: number): string {
  const query = new URLSearchParams();

  for (const key of FILTER_KEYS) {
    const value = single(params, key);

    if (value !== "") {
      query.set(key, value);
    }
  }

  if (page > 1) {
    query.set("sayfa", String(page));
  }

  const search = query.toString();

  return search === "" ? "" : `?${search}`;
}

/**
 * Katalog görünümü (şartname 10.2 – 10.6).
 *
 * Hem `/tr/urunler` hem de `/tr/urunler/[kategori-slug]` aynı görünümü
 * kullanır; ikincisinde kategori adresten gelir ve adres değişmez.
 */
type CatalogViewProps = {
  locale: LocaleCode;
  searchParams: SearchParams;
  /** Adresten gelen kategori; verilirse filtre kutusundakinin yerine geçer. */
  categorySlug?: string;
  /** Ekmek kırıntısında gösterilecek ek maddeler. */
  extraBreadcrumbs?: { label: string; href?: string }[];
  /** Sayfa başlığı; kategori sayfasında kategori adı kullanılır. */
  title?: string;
  /** Sayfalama ve dil bağlantılarının temel adresi. */
  basePath?: string;
  alternatePath: string;
};

export async function CatalogView({
  locale,
  searchParams: search,
  categorySlug,
  extraBreadcrumbs = [],
  title,
  basePath,
  alternatePath,
}: CatalogViewProps) {
  const dictionary = getDictionary(locale);
  const prismaLocale = toPrismaLocale(locale);
  const baseHref = basePath ?? catalogPath(locale);
  const query = { ...readQuery(search, locale), ...(categorySlug ? { categorySlug } : {}) };

  const [result, categories, brands, { settings }] = await Promise.all([
    listCatalogProducts(query),
    getPublicCategoryTree(prismaLocale),
    getPublicBrands(prismaLocale),
    getSiteSettingsView(),
  ]);

  const isFiltered =
    query.search !== "" ||
    query.categorySlug !== null ||
    query.subcategorySlug !== null ||
    query.brandSlug !== null ||
    query.stockStatus !== null;

  return (
    <SiteShell locale={locale} alternatePath={alternatePath}>
      <Breadcrumb
        dictionary={dictionary}
        items={[
          { label: dictionary.nav.home, href: homePath(locale) },
          extraBreadcrumbs.length === 0
            ? { label: dictionary.catalog.title }
            : { label: dictionary.catalog.title, href: catalogPath(locale) },
          ...extraBreadcrumbs,
        ]}
      />

      <h1 className="text-2xl font-semibold">{title ?? dictionary.catalog.title}</h1>

      <div className="mt-4">
        <CatalogFilters
          locale={locale}
          dictionary={dictionary}
          query={query}
          categories={categories}
          brands={brands}
        />
      </div>

      <p className="mt-4 text-sm text-foreground-muted">
        {`${result.total} ${dictionary.catalog.productsFound}`}
      </p>

      {result.total === 0 ? (
        <p className="mt-6 rounded-card border border-dashed border-border p-8 text-center text-sm text-foreground-muted">
          {isFiltered ? dictionary.catalog.noResults : dictionary.catalog.empty}
        </p>
      ) : (
        <>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {result.items.map((product) => (
              <ProductCard
                key={product.id}
                locale={locale}
                dictionary={dictionary}
                product={product}
                defaultImageMediaId={settings.defaultProductImageMediaId}
              />
            ))}
          </div>

          <div className="mt-6">
            <Pagination
              page={result.page}
              pageCount={result.pageCount}
              label={dictionary.catalog.pagination}
              summary={`${result.total} ${dictionary.catalog.productsFound} · ${dictionary.catalog.pageLabel} ${result.page} ${dictionary.catalog.pageOf} ${result.pageCount}`}
              previousLabel={dictionary.actions.previous}
              nextLabel={dictionary.actions.next}
              hrefFor={(page) => `${baseHref}${buildQueryString(search, page)}`}
            />
          </div>
        </>
      )}
    </SiteShell>
  );
}
