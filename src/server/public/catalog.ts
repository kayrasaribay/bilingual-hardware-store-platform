import type { Locale, Prisma, SalesUnit, StockStatus } from "@/generated/prisma/client";
import { prisma } from "@/lib/db/client";

/**
 * Halka açık katalog sorguları (şartname 10, 11, 13).
 *
 * Yalnızca yayında ve aktif kayıtlar döner. Fiyat alanı yoktur
 * (şartname 3.3). Yetkilendirme gerekmez; bu veriler ziyaretçiye açıktır.
 */

/** Sayfa başına ürün sayısı (şartname 10.6). */
export const CATALOG_PAGE_SIZE = 24;

export const CATALOG_SORTS = ["varsayilan", "ad-az", "ad-za", "yeni", "one-cikan"] as const;

export type CatalogSort = (typeof CATALOG_SORTS)[number];

export type PublicCategory = {
  id: string;
  name: string;
  slug: string;
  shortDescription: string;
  imageMediaId: string | null;
  children: PublicCategory[];
};

export type PublicProductCard = {
  id: string;
  name: string;
  slug: string;
  categoryName: string;
  categorySlug: string;
  brandName: string | null;
  stockStatus: StockStatus;
  mainImageMediaId: string | null;
  mainImageAlt: string;
};

export type PublicBrand = {
  id: string;
  name: string;
  slug: string;
  description: string;
  websiteUrl: string | null;
  logoMediaId: string | null;
};

/** Yayında ve aktif ürünler için ortak koşul. */
const publishedProduct: Prisma.ProductWhereInput = {
  publicationStatus: "PUBLISHED",
  isActive: true,
  archivedAt: null,
};

/** Aktif kategori ağacı; katalog filtreleri ve alt bilgi bunu kullanır. */
export async function getPublicCategoryTree(locale: Locale): Promise<PublicCategory[]> {
  const categories = await prisma.category.findMany({
    where: { isActive: true, archivedAt: null },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    select: {
      id: true,
      parentId: true,
      imageMediaId: true,
      translations: {
        where: { locale },
        select: { name: true, slug: true, shortDescription: true },
      },
    },
  });

  const toCategory = (item: (typeof categories)[number]): PublicCategory => ({
    id: item.id,
    name: item.translations[0]?.name ?? "",
    slug: item.translations[0]?.slug ?? "",
    shortDescription: item.translations[0]?.shortDescription ?? "",
    imageMediaId: item.imageMediaId,
    children: [],
  });

  return categories
    .filter((item) => item.parentId === null)
    .map((parent) => ({
      ...toCategory(parent),
      children: categories
        .filter((child) => child.parentId === parent.id)
        .map((child) => toCategory(child)),
    }));
}

/** Ana sayfada gösterilecek kategoriler; en fazla sekiz tanesi (şartname 9.3). */
export async function getHomeCategories(locale: Locale, limit = 8): Promise<PublicCategory[]> {
  const categories = await prisma.category.findMany({
    where: { isActive: true, archivedAt: null, showOnHome: true },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    take: limit,
    select: {
      id: true,
      imageMediaId: true,
      translations: {
        where: { locale },
        select: { name: true, slug: true, shortDescription: true },
      },
    },
  });

  return categories.map((item) => ({
    id: item.id,
    name: item.translations[0]?.name ?? "",
    slug: item.translations[0]?.slug ?? "",
    shortDescription: item.translations[0]?.shortDescription ?? "",
    imageMediaId: item.imageMediaId,
    children: [],
  }));
}

const productCardSelect = (locale: Locale) =>
  ({
    id: true,
    stockStatus: true,
    translations: { where: { locale }, select: { name: true, slug: true } },
    category: {
      select: { translations: { where: { locale }, select: { name: true, slug: true } } },
    },
    brand: { select: { name: true } },
    images: {
      orderBy: { sortOrder: "asc" },
      take: 1,
      select: { mediaAssetId: true, altTextTr: true, altTextEn: true },
    },
  }) satisfies Prisma.ProductSelect;

type ProductCardRow = {
  id: string;
  stockStatus: StockStatus;
  translations: { name: string; slug: string }[];
  category: { translations: { name: string; slug: string }[] };
  brand: { name: string } | null;
  images: { mediaAssetId: string; altTextTr: string; altTextEn: string }[];
};

function toCard(row: ProductCardRow, locale: Locale): PublicProductCard {
  const image = row.images[0];
  const name = row.translations[0]?.name ?? "";

  return {
    id: row.id,
    name,
    slug: row.translations[0]?.slug ?? "",
    categoryName: row.category.translations[0]?.name ?? "",
    categorySlug: row.category.translations[0]?.slug ?? "",
    brandName: row.brand?.name ?? null,
    stockStatus: row.stockStatus,
    mainImageMediaId: image?.mediaAssetId ?? null,
    mainImageAlt: (locale === "TR" ? image?.altTextTr : image?.altTextEn) || name,
  };
}

/** Öne çıkan ürünler (şartname 9.4). */
export async function getFeaturedProducts(locale: Locale, limit = 8): Promise<PublicProductCard[]> {
  const rows = await prisma.product.findMany({
    where: { ...publishedProduct, isFeatured: true },
    orderBy: [{ sortOrder: "asc" }, { publishedAt: "desc" }],
    take: limit,
    select: productCardSelect(locale),
  });

  return rows.map((row) => toCard(row, locale));
}

export type CatalogQuery = {
  locale: Locale;
  search: string;
  categorySlug: string | null;
  subcategorySlug: string | null;
  brandSlug: string | null;
  stockStatus: StockStatus | null;
  sort: CatalogSort;
  page: number;
};

export type CatalogResult = {
  items: PublicProductCard[];
  total: number;
  page: number;
  pageCount: number;
};

/**
 * Katalog listesi (şartname 10.2 – 10.6).
 * Filtreleme, arama ve sayfalama veritabanında yapılır.
 */
export async function listCatalogProducts(query: CatalogQuery): Promise<CatalogResult> {
  // Sorgu çeviri satırı üzerinden kurulur; ada göre sıralama ancak böylece
  // veritabanında yapılabilir (yönetim panelindeki liste ile aynı yaklaşım).
  const where: Prisma.ProductTranslationWhereInput = {
    locale: query.locale,
    product: buildCatalogWhere(query),
  };

  const page = Math.max(1, query.page);

  const [total, rows] = await Promise.all([
    prisma.productTranslation.count({ where }),
    prisma.productTranslation.findMany({
      where,
      orderBy: buildCatalogOrder(query.sort),
      skip: (page - 1) * CATALOG_PAGE_SIZE,
      take: CATALOG_PAGE_SIZE,
      select: { product: { select: productCardSelect(query.locale) } },
    }),
  ]);

  return {
    items: rows.map((row) => toCard(row.product, query.locale)),
    total,
    page,
    pageCount: Math.max(1, Math.ceil(total / CATALOG_PAGE_SIZE)),
  };
}

function buildCatalogWhere(query: CatalogQuery): Prisma.ProductWhereInput {
  const where: Prisma.ProductWhereInput = { ...publishedProduct };
  const and: Prisma.ProductWhereInput[] = [];

  // Alt kategori seçilmişse doğrudan ona; yalnızca ana kategori seçilmişse
  // kendisine veya alt kategorilerine bağlı ürünler listelenir.
  if (query.subcategorySlug !== null) {
    and.push({
      category: { translations: { some: { locale: query.locale, slug: query.subcategorySlug } } },
    });
  } else if (query.categorySlug !== null) {
    and.push({
      OR: [
        {
          category: { translations: { some: { locale: query.locale, slug: query.categorySlug } } },
        },
        {
          category: {
            parent: { translations: { some: { locale: query.locale, slug: query.categorySlug } } },
          },
        },
      ],
    });
  }

  if (query.brandSlug !== null) {
    and.push({ brand: { slug: query.brandSlug, isActive: true } });
  }

  if (query.stockStatus !== null) {
    and.push({ stockStatus: query.stockStatus });
  }

  // Arama; şartname 10.4'teki alanları kapsar.
  if (query.search !== "") {
    const contains = { contains: query.search, mode: "insensitive" as const };

    and.push({
      OR: [
        { translations: { some: { locale: query.locale, name: contains } } },
        { translations: { some: { locale: query.locale, shortDescription: contains } } },
        { sku: contains },
        { brand: { name: contains } },
        { category: { translations: { some: { locale: query.locale, name: contains } } } },
        {
          category: {
            parent: { translations: { some: { locale: query.locale, name: contains } } },
          },
        },
        {
          specifications: {
            some: {
              OR: [{ valueTr: contains }, { valueEn: contains }],
            },
          },
        },
      ],
    });
  }

  if (and.length > 0) {
    where.AND = and;
  }

  return where;
}

function buildCatalogOrder(sort: CatalogSort): Prisma.ProductTranslationOrderByWithRelationInput[] {
  switch (sort) {
    case "ad-az":
      return [{ name: "asc" }];
    case "ad-za":
      return [{ name: "desc" }];
    case "yeni":
      return [{ product: { publishedAt: "desc" } }, { product: { createdAt: "desc" } }];
    case "one-cikan":
      return [{ product: { isFeatured: "desc" } }, { product: { sortOrder: "asc" } }];
    default:
      return [{ product: { sortOrder: "asc" } }, { product: { createdAt: "desc" } }];
  }
}

export type PublicProductDetail = {
  id: string;
  name: string;
  slug: string;
  shortDescription: string;
  description: string;
  usageAreas: string[];
  seoTitle: string;
  seoDescription: string;
  sku: string | null;
  stockStatus: StockStatus;
  salesUnit: SalesUnit;
  customUnit: string | null;
  categoryName: string;
  categorySlug: string;
  parentCategoryName: string | null;
  parentCategorySlug: string | null;
  brandName: string | null;
  images: { mediaAssetId: string; alt: string }[];
  specifications: { label: string; value: string }[];
  /** Diğer dildeki adresi kurmak için gereken slug'lar (şartname 20.5). */
  alternate: { productSlug: string; categorySlug: string } | null;
};

/** Ürün detayı; kategori slug'ı da adresle eşleşmelidir. */
export async function getPublicProduct(
  locale: Locale,
  categorySlug: string,
  productSlug: string,
): Promise<PublicProductDetail | null> {
  const other: Locale = locale === "TR" ? "EN" : "TR";

  const product = await prisma.product.findFirst({
    where: {
      ...publishedProduct,
      translations: { some: { locale, slug: productSlug } },
    },
    include: {
      translations: true,
      images: { orderBy: { sortOrder: "asc" } },
      specifications: { orderBy: { sortOrder: "asc" } },
      category: { include: { translations: true, parent: { include: { translations: true } } } },
      brand: true,
    },
  });

  if (!product) {
    return null;
  }

  const categoryTranslation = product.category.translations.find((item) => item.locale === locale);
  const parentTranslation = product.category.parent?.translations.find(
    (item) => item.locale === locale,
  );

  // Adresteki kategori, ürünün kategorisi veya onun üst kategorisi olmalıdır.
  const matchesCategory =
    categoryTranslation?.slug === categorySlug || parentTranslation?.slug === categorySlug;

  if (!matchesCategory) {
    return null;
  }

  const translation = product.translations.find((item) => item.locale === locale);
  const otherTranslation = product.translations.find((item) => item.locale === other);
  const otherCategory = product.category.translations.find((item) => item.locale === other);
  const isTr = locale === "TR";

  return {
    id: product.id,
    name: translation?.name ?? "",
    slug: translation?.slug ?? "",
    shortDescription: translation?.shortDescription ?? "",
    description: translation?.description ?? "",
    usageAreas: translation?.usageAreas ?? [],
    seoTitle: translation?.seoTitle ?? "",
    seoDescription: translation?.seoDescription ?? "",
    sku: product.sku,
    stockStatus: product.stockStatus,
    salesUnit: product.salesUnit,
    customUnit: isTr ? product.customUnitTr : product.customUnitEn,
    categoryName: categoryTranslation?.name ?? "",
    categorySlug: categoryTranslation?.slug ?? "",
    parentCategoryName: parentTranslation?.name ?? null,
    parentCategorySlug: parentTranslation?.slug ?? null,
    brandName: product.brand?.name ?? null,
    images: product.images.map((image) => ({
      mediaAssetId: image.mediaAssetId,
      alt: (isTr ? image.altTextTr : image.altTextEn) || (translation?.name ?? ""),
    })),
    specifications: product.specifications.map((row) => ({
      label: isTr ? row.labelTr : row.labelEn,
      value: isTr ? row.valueTr : row.valueEn,
    })),
    alternate:
      otherTranslation && otherCategory
        ? { productSlug: otherTranslation.slug, categorySlug: otherCategory.slug }
        : null,
  };
}

/** Katalogda seçili kategoriyi slug'a göre bulur. */
export async function findCategoryBySlug(
  locale: Locale,
  slug: string,
): Promise<{
  name: string;
  slug: string;
  parentSlug: string | null;
  alternateSlug: string | null;
  /** Kategori SEO alanları (şartname 24.6). */
  shortDescription: string;
  seoTitle: string;
  seoDescription: string;
  imageMediaId: string | null;
} | null> {
  const other: Locale = locale === "TR" ? "EN" : "TR";

  const category = await prisma.category.findFirst({
    where: { isActive: true, archivedAt: null, translations: { some: { locale, slug } } },
    include: { translations: true, parent: { include: { translations: true } } },
  });

  if (!category) {
    return null;
  }

  const current = category.translations.find((item) => item.locale === locale);
  const parent = category.parent?.translations.find((item) => item.locale === locale);

  return {
    name: current?.name ?? "",
    slug: current?.slug ?? "",
    parentSlug: parent?.slug ?? null,
    alternateSlug: category.translations.find((item) => item.locale === other)?.slug ?? null,
    shortDescription: current?.shortDescription ?? "",
    seoTitle: current?.seoTitle ?? "",
    seoDescription: current?.seoDescription ?? "",
    imageMediaId: category.imageMediaId,
  };
}

/** Aktif markalar (şartname 13). */
export async function getPublicBrands(
  locale: Locale,
  onlyWithLogo = false,
): Promise<PublicBrand[]> {
  const brands = await prisma.brand.findMany({
    where: { isActive: true, ...(onlyWithLogo ? { logoMediaId: { not: null } } : {}) },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    select: {
      id: true,
      name: true,
      slug: true,
      websiteUrl: true,
      logoMediaId: true,
      translations: { where: { locale }, select: { description: true } },
    },
  });

  return brands.map((brand) => ({
    id: brand.id,
    name: brand.name,
    slug: brand.slug,
    description: brand.translations[0]?.description ?? "",
    websiteUrl: brand.websiteUrl,
    logoMediaId: brand.logoMediaId,
  }));
}
