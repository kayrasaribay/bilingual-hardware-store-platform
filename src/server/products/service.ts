import type {
  Locale,
  Prisma,
  PublicationStatus,
  SalesUnit,
  StockStatus,
} from "@/generated/prisma/client";
import { prisma } from "@/lib/db/client";
import { productPath } from "@/lib/routes";
import { slugify } from "@/lib/slug";
import { recordAudit } from "@/server/audit/service";
import { requireAdmin } from "@/server/auth/session";
import { recordPathChanges } from "@/server/redirects/service";
import { RuleError } from "@/server/rule-error";

import { BULK_ACTIONS, PRODUCTS_PER_PAGE, type BulkAction, type ProductSort } from "./constants";
import { publishBlockers, type ProductInput } from "./schemas";

export {
  BULK_ACTIONS,
  BULK_ACTION_LABELS,
  PRODUCTS_PER_PAGE,
  PRODUCT_SORTS,
  PRODUCT_SORT_LABELS,
  type BulkAction,
  type ProductSort,
} from "./constants";

/**
 * Ürün servisi (şartname 11, 18.4, 30.2).
 *
 * Fiyat ve stok adedi tutulmaz. Silme yerine arşivleme varsayılandır
 * (şartname 41.3); kalıcı silme yalnızca açık onayla yapılır.
 */

export type ProductListItem = {
  id: string;
  nameTr: string;
  slugTr: string;
  sku: string | null;
  categoryName: string;
  brandName: string | null;
  stockStatus: StockStatus;
  salesUnit: SalesUnit;
  publicationStatus: PublicationStatus;
  isActive: boolean;
  isFeatured: boolean;
  updatedAt: Date;
  mainImageMediaId: string | null;
  imageCount: number;
};

export type ProductFilters = {
  search: string;
  categoryId: string | null;
  brandId: string | null;
  publicationStatus: PublicationStatus | null;
  stockStatus: StockStatus | null;
  sort: ProductSort;
  page: number;
};

export type ProductListResult = {
  items: ProductListItem[];
  total: number;
  page: number;
  pageCount: number;
};

/**
 * Ürün listesi (şartname 18.3).
 *
 * Sorgu Türkçe çeviri satırı üzerinden kurulur; ada göre sıralama böylece
 * veritabanında yapılabilir. Filtreleme ve sayfalama da veritabanındadır;
 * istemciye yalnızca sayfadaki kayıtlar gönderilir.
 */
export async function listProducts(filters: ProductFilters): Promise<ProductListResult> {
  const where: Prisma.ProductTranslationWhereInput = {
    locale: "TR",
    product: buildWhere(filters),
  };

  const page = Math.max(1, filters.page);

  const [total, rows] = await Promise.all([
    prisma.productTranslation.count({ where }),
    prisma.productTranslation.findMany({
      where,
      orderBy: buildOrderBy(filters.sort),
      skip: (page - 1) * PRODUCTS_PER_PAGE,
      take: PRODUCTS_PER_PAGE,
      select: {
        name: true,
        slug: true,
        product: {
          select: {
            id: true,
            sku: true,
            stockStatus: true,
            salesUnit: true,
            publicationStatus: true,
            isActive: true,
            isFeatured: true,
            updatedAt: true,
            category: { select: { translations: { select: { locale: true, name: true } } } },
            brand: { select: { name: true } },
            images: { orderBy: { sortOrder: "asc" }, take: 1, select: { mediaAssetId: true } },
            _count: { select: { images: true } },
          },
        },
      },
    }),
  ]);

  const items = rows.map(({ name, slug, product }) => ({
    id: product.id,
    nameTr: name,
    slugTr: slug,
    sku: product.sku,
    categoryName: product.category.translations.find((item) => item.locale === "TR")?.name ?? "",
    brandName: product.brand?.name ?? null,
    stockStatus: product.stockStatus,
    salesUnit: product.salesUnit,
    publicationStatus: product.publicationStatus,
    isActive: product.isActive,
    isFeatured: product.isFeatured,
    updatedAt: product.updatedAt,
    mainImageMediaId: product.images[0]?.mediaAssetId ?? null,
    imageCount: product._count.images,
  }));

  return {
    items,
    total,
    page,
    pageCount: Math.max(1, Math.ceil(total / PRODUCTS_PER_PAGE)),
  };
}

function buildWhere(filters: ProductFilters): Prisma.ProductWhereInput {
  const where: Prisma.ProductWhereInput = {};

  if (filters.categoryId !== null) {
    where.categoryId = filters.categoryId;
  }

  if (filters.brandId !== null) {
    where.brandId = filters.brandId;
  }

  if (filters.publicationStatus !== null) {
    where.publicationStatus = filters.publicationStatus;
  }

  if (filters.stockStatus !== null) {
    where.stockStatus = filters.stockStatus;
  }

  // Arama ürün adı, SKU ve marka adı üzerinden çalışır (şartname 40.1).
  if (filters.search !== "") {
    where.OR = [
      { translations: { some: { name: { contains: filters.search, mode: "insensitive" } } } },
      { sku: { contains: filters.search, mode: "insensitive" } },
      { brand: { name: { contains: filters.search, mode: "insensitive" } } },
    ];
  }

  return where;
}

function buildOrderBy(sort: ProductSort): Prisma.ProductTranslationOrderByWithRelationInput[] {
  switch (sort) {
    case "yeni":
      return [{ product: { createdAt: "desc" } }];
    case "eski":
      return [{ product: { createdAt: "asc" } }];
    case "ad-az":
      return [{ name: "asc" }];
    case "ad-za":
      return [{ name: "desc" }];
    default:
      return [{ product: { updatedAt: "desc" } }];
  }
}

export type ProductDetail = ProductInput & { id: string; publishedAt: Date | null };

export async function getProductDetail(id: string): Promise<ProductDetail | null> {
  const product = await prisma.product.findUnique({
    where: { id },
    include: {
      translations: true,
      images: { orderBy: { sortOrder: "asc" } },
      specifications: { orderBy: { sortOrder: "asc" } },
    },
  });

  if (!product) {
    return null;
  }

  const tr = translated(product.translations, "TR");
  const en = translated(product.translations, "EN");

  return {
    id: product.id,
    publishedAt: product.publishedAt,
    nameTr: tr?.name ?? "",
    nameEn: en?.name ?? "",
    slugTr: tr?.slug ?? "",
    slugEn: en?.slug ?? "",
    categoryId: product.categoryId,
    brandId: product.brandId,
    sku: product.sku,
    externalId: product.externalId,
    stockStatus: product.stockStatus,
    salesUnit: product.salesUnit,
    customUnitTr: product.customUnitTr,
    customUnitEn: product.customUnitEn,
    shortDescriptionTr: tr?.shortDescription ?? "",
    shortDescriptionEn: en?.shortDescription ?? "",
    descriptionTr: tr?.description ?? "",
    descriptionEn: en?.description ?? "",
    usageAreasTr: tr?.usageAreas ?? [],
    usageAreasEn: en?.usageAreas ?? [],
    seoTitleTr: tr?.seoTitle ?? "",
    seoTitleEn: en?.seoTitle ?? "",
    seoDescriptionTr: tr?.seoDescription ?? "",
    seoDescriptionEn: en?.seoDescription ?? "",
    images: product.images.map((image) => ({
      mediaAssetId: image.mediaAssetId,
      altTextTr: image.altTextTr,
      altTextEn: image.altTextEn,
    })),
    specifications: product.specifications.map((row) => ({
      labelTr: row.labelTr,
      labelEn: row.labelEn,
      valueTr: row.valueTr,
      valueEn: row.valueEn,
    })),
    isFeatured: product.isFeatured,
    isActive: product.isActive,
    publicationStatus: product.publicationStatus,
    sortOrder: product.sortOrder,
  };
}

export async function createProduct(input: ProductInput): Promise<string> {
  await requireAdmin();

  await assertCategoryUsable(input.categoryId);
  await assertBrandUsable(input.brandId);
  await assertSlugsAvailable(input, null);
  await assertIdentifiersAvailable(input, null);
  assertPublishable(input);
  await assertImagesExist(input);

  const product = await prisma.$transaction(async (tx) => {
    const created = await tx.product.create({
      data: {
        ...scalarData(input),
        translations: { create: [translationData("TR", input), translationData("EN", input)] },
        images: { create: imageData(input) },
        specifications: { create: specificationData(input) },
      },
      select: { id: true },
    });

    return created;
  });

  await recordAudit({
    action: "product.create",
    entityType: "Product",
    entityId: product.id,
    entityLabel: input.nameTr,
    after: auditProduct(input),
  });

  return product.id;
}

export async function updateProduct(id: string, input: ProductInput): Promise<void> {
  await requireAdmin();

  const existing = await prisma.product.findUnique({
    where: { id },
    select: {
      publicationStatus: true,
      translations: { select: { locale: true, slug: true } },
      category: { select: { translations: { select: { locale: true, slug: true } } } },
    },
  });

  if (!existing) {
    throw new RuleError("Ürün bulunamadı.");
  }

  await assertCategoryUsable(input.categoryId);
  await assertBrandUsable(input.brandId);
  await assertSlugsAvailable(input, id);
  await assertIdentifiersAvailable(input, id);
  assertPublishable(input);
  await assertImagesExist(input);

  const newCategorySlugs = await categorySlugs(input.categoryId);

  await prisma.$transaction(async (tx) => {
    // Adres değişmişse eski adres yeni adrese yönlendirilir (şartname 20.4).
    await recordPathChanges(
      tx,
      (["TR", "EN"] as const).map((locale) => ({
        from: productPath(
          locale,
          existing.category.translations.find((item) => item.locale === locale)?.slug ?? "",
          existing.translations.find((item) => item.locale === locale)?.slug ?? "",
        ),
        to: productPath(
          locale,
          newCategorySlugs[locale],
          locale === "TR" ? input.slugTr : input.slugEn,
        ),
      })),
    );

    await tx.product.update({
      where: { id },
      data: {
        ...scalarData(input),
        publishedAt: publishedAtFor(input.publicationStatus, existing.publicationStatus),
      },
    });

    for (const locale of ["TR", "EN"] as const) {
      await tx.productTranslation.upsert({
        where: { productId_locale: { productId: id, locale } },
        create: { productId: id, ...translationData(locale, input) },
        update: translationData(locale, input),
      });
    }

    // Görseller ve teknik özellikler tümüyle yeniden yazılır; sıralama
    // gönderilen listenin sırasıdır (şartname 23.5).
    await tx.productImage.deleteMany({ where: { productId: id } });
    await tx.productImage.createMany({
      data: imageData(input).map((image) => ({ ...image, productId: id })),
    });

    await tx.productSpecification.deleteMany({ where: { productId: id } });
    await tx.productSpecification.createMany({
      data: specificationData(input).map((row) => ({ ...row, productId: id })),
    });
  });

  await recordAudit({
    // Yayına alma ayrı bir işlem olarak kaydedilir (şartname 27.7).
    action:
      existing.publicationStatus !== "PUBLISHED" && input.publicationStatus === "PUBLISHED"
        ? "product.publish"
        : "product.update",
    entityType: "Product",
    entityId: id,
    entityLabel: input.nameTr,
    before: { publicationStatus: existing.publicationStatus },
    after: auditProduct(input),
  });
}

/** Arşivleme, ürünlerde varsayılan "kaldırma" davranışıdır (şartname 41.3). */
export async function archiveProduct(id: string): Promise<void> {
  await requireAdmin();

  const product = await prisma.product.findUnique({ where: { id }, select: { id: true } });

  if (!product) {
    throw new RuleError("Ürün bulunamadı.");
  }

  await prisma.product.update({
    where: { id },
    data: { publicationStatus: "ARCHIVED", isActive: false, archivedAt: new Date() },
  });

  await recordAudit({ action: "product.archive", entityType: "Product", entityId: id });
}

/**
 * Kalıcı silme. Ürüne bağlı görsel ve teknik özellik kayıtları veritabanı
 * tarafından birlikte silinir; yüklenen medya dosyaları başka kayıtlarda da
 * kullanılabildiği için silinmez (şartname 18.7).
 */
export async function deleteProduct(id: string): Promise<void> {
  await requireAdmin();

  const product = await prisma.product.findUnique({ where: { id }, select: { id: true } });

  if (!product) {
    throw new RuleError("Ürün bulunamadı.");
  }

  await prisma.product.delete({ where: { id } });

  await recordAudit({ action: "product.delete", entityType: "Product", entityId: id });
}

/** Ürünü kopyalar; kopya her zaman taslak olur (şartname 18.4). */
export async function duplicateProduct(id: string): Promise<string> {
  await requireAdmin();

  const detail = await getProductDetail(id);

  if (!detail) {
    throw new RuleError("Ürün bulunamadı.");
  }

  const suffix = Date.now().toString(36);

  return createProduct({
    ...detail,
    nameTr: `${detail.nameTr} (kopya)`,
    nameEn: `${detail.nameEn} (copy)`,
    slugTr: slugify(`${detail.slugTr}-kopya-${suffix}`),
    slugEn: slugify(`${detail.slugEn}-copy-${suffix}`),
    sku: null,
    externalId: null,
    publicationStatus: "DRAFT",
    isActive: false,
  });
}

/**
 * Toplu işlem (şartname 18.4, 41.4).
 * Yayınlama, eksik zorunlu alanı olan ürünleri atlar ve sayısını bildirir.
 */
export async function applyBulkAction(
  action: BulkAction,
  productIds: string[],
): Promise<{ changed: number; skipped: number }> {
  await requireAdmin();

  if (productIds.length === 0) {
    throw new RuleError("Önce en az bir ürün seçin.");
  }

  if (action === "yayinla") {
    const products = await prisma.product.findMany({
      where: { id: { in: productIds } },
      select: {
        id: true,
        translations: { select: { locale: true, name: true, shortDescription: true } },
      },
    });

    const publishable = products
      .filter((product) =>
        (["TR", "EN"] as const).every((locale) => {
          const translation = product.translations.find((item) => item.locale === locale);

          return (
            translation !== undefined &&
            translation.name.trim() !== "" &&
            translation.shortDescription.trim() !== ""
          );
        }),
      )
      .map((product) => product.id);

    if (publishable.length > 0) {
      await prisma.product.updateMany({
        where: { id: { in: publishable } },
        data: { publicationStatus: "PUBLISHED", isActive: true, publishedAt: new Date() },
      });
    }

    await recordAudit({
      action: "product.publish",
      entityType: "Product",
      after: { islem: action, degisen: publishable.length },
    });

    return { changed: publishable.length, skipped: productIds.length - publishable.length };
  }

  const data = bulkUpdateData(action);
  const result = await prisma.product.updateMany({ where: { id: { in: productIds } }, data });

  await recordAudit({
    action: "product.bulk",
    entityType: "Product",
    after: { islem: action, degisen: result.count },
  });

  return { changed: result.count, skipped: productIds.length - result.count };
}

function bulkUpdateData(
  action: Exclude<BulkAction, "yayinla">,
): Prisma.ProductUpdateManyMutationInput {
  switch (action) {
    case "taslak":
      return { publicationStatus: "DRAFT" };
    case "arsivle":
      return { publicationStatus: "ARCHIVED", isActive: false, archivedAt: new Date() };
    case "aktif":
      return { isActive: true };
    case "pasif":
      return { isActive: false };
    case "one-cikar":
      return { isFeatured: true };
    default:
      return { isFeatured: false };
  }
}

// --- Yardımcılar -------------------------------------------------------------

/** İşlem kaydına yazılan ürün özeti; tüm alanlar değil, anlamlı olanlar. */
function auditProduct(input: ProductInput) {
  return {
    nameTr: input.nameTr,
    nameEn: input.nameEn,
    slugTr: input.slugTr,
    slugEn: input.slugEn,
    sku: input.sku,
    externalId: input.externalId,
    categoryId: input.categoryId,
    brandId: input.brandId,
    stockStatus: input.stockStatus,
    salesUnit: input.salesUnit,
    publicationStatus: input.publicationStatus,
    isActive: input.isActive,
    isFeatured: input.isFeatured,
  };
}

function translated<T extends { locale: Locale }>(items: T[], locale: Locale): T | undefined {
  return items.find((item) => item.locale === locale);
}

function scalarData(input: ProductInput) {
  return {
    categoryId: input.categoryId,
    brandId: input.brandId,
    sku: input.sku,
    externalId: input.externalId,
    stockStatus: input.stockStatus,
    salesUnit: input.salesUnit,
    customUnitTr: input.salesUnit === "OTHER" ? input.customUnitTr : null,
    customUnitEn: input.salesUnit === "OTHER" ? input.customUnitEn : null,
    isFeatured: input.isFeatured,
    isActive: input.isActive,
    publicationStatus: input.publicationStatus,
    sortOrder: input.sortOrder,
  };
}

function translationData(locale: Locale, input: ProductInput) {
  const isTr = locale === "TR";

  return {
    locale,
    name: isTr ? input.nameTr : input.nameEn,
    slug: isTr ? input.slugTr : input.slugEn,
    shortDescription: isTr ? input.shortDescriptionTr : input.shortDescriptionEn,
    description: isTr ? input.descriptionTr : input.descriptionEn,
    usageAreas: isTr ? input.usageAreasTr : input.usageAreasEn,
    seoTitle: isTr ? input.seoTitleTr : input.seoTitleEn,
    seoDescription: isTr ? input.seoDescriptionTr : input.seoDescriptionEn,
  };
}

/** Alternatif metin boş bırakılırsa ürün adından üretilir (şartname 23.4). */
function imageData(input: ProductInput) {
  return input.images.map((image, index) => ({
    mediaAssetId: image.mediaAssetId,
    sortOrder: index,
    altTextTr: image.altTextTr === "" ? input.nameTr : image.altTextTr,
    altTextEn: image.altTextEn === "" ? input.nameEn : image.altTextEn,
  }));
}

function specificationData(input: ProductInput) {
  return input.specifications.map((row, index) => ({ ...row, sortOrder: index }));
}

function publishedAtFor(next: PublicationStatus, previous: PublicationStatus): Date | undefined {
  if (next === "PUBLISHED" && previous !== "PUBLISHED") {
    return new Date();
  }

  return undefined;
}

async function categorySlugs(categoryId: string): Promise<Record<Locale, string>> {
  const category = await prisma.category.findUnique({
    where: { id: categoryId },
    select: { translations: { select: { locale: true, slug: true } } },
  });

  return {
    TR: category?.translations.find((item) => item.locale === "TR")?.slug ?? "",
    EN: category?.translations.find((item) => item.locale === "EN")?.slug ?? "",
  };
}

/** Kategori aktif ve geçerli olmalıdır (şartname 30.2). */
async function assertCategoryUsable(categoryId: string): Promise<void> {
  const category = await prisma.category.findUnique({
    where: { id: categoryId },
    select: { isActive: true },
  });

  if (!category) {
    throw new RuleError("Seçilen kategori bulunamadı.", "categoryId");
  }

  if (!category.isActive) {
    throw new RuleError("Pasif bir kategoriye ürün bağlanamaz.", "categoryId");
  }
}

async function assertBrandUsable(brandId: string | null): Promise<void> {
  if (brandId === null) {
    return;
  }

  const brand = await prisma.brand.findUnique({
    where: { id: brandId },
    select: { isActive: true },
  });

  if (!brand) {
    throw new RuleError("Seçilen marka bulunamadı.", "brandId");
  }

  if (!brand.isActive) {
    throw new RuleError("Pasif bir marka seçilemez.", "brandId");
  }
}

async function assertSlugsAvailable(input: ProductInput, id: string | null): Promise<void> {
  const pairs = [
    { locale: "TR" as const, slug: input.slugTr, field: "slugTr" },
    { locale: "EN" as const, slug: input.slugEn, field: "slugEn" },
  ];

  for (const pair of pairs) {
    const owner = await prisma.productTranslation.findUnique({
      where: { locale_slug: { locale: pair.locale, slug: pair.slug } },
      select: { productId: true },
    });

    if (owner && owner.productId !== id) {
      throw new RuleError("Bu slug başka bir üründe kullanılıyor.", pair.field);
    }
  }
}

/** SKU ve harici ürün kodu benzersizdir (şartname 28.8). */
async function assertIdentifiersAvailable(input: ProductInput, id: string | null): Promise<void> {
  const pairs: { field: "sku" | "externalId"; value: string | null; label: string }[] = [
    { field: "sku", value: input.sku, label: "Bu ürün kodu başka bir üründe kullanılıyor." },
    {
      field: "externalId",
      value: input.externalId,
      label: "Bu harici ürün kodu başka bir üründe kullanılıyor.",
    },
  ];

  for (const pair of pairs) {
    if (pair.value === null) {
      continue;
    }

    const owner = await prisma.product.findFirst({
      where: { [pair.field]: pair.value },
      select: { id: true },
    });

    if (owner && owner.id !== id) {
      throw new RuleError(pair.label, pair.field);
    }
  }
}

/** Yayına alınan üründe zorunlu alanlar dolu olmalıdır (şartname 18.4). */
function assertPublishable(input: ProductInput): void {
  if (input.publicationStatus !== "PUBLISHED") {
    return;
  }

  const blockers = publishBlockers(input);

  if (blockers.length > 0) {
    throw new RuleError(
      `Ürün yayına alınamaz. Eksik alanlar: ${blockers.join(", ")}.`,
      "publicationStatus",
    );
  }
}

/** Seçilen görsellerin gerçekten var olduğu doğrulanır. */
async function assertImagesExist(input: ProductInput): Promise<void> {
  if (input.images.length === 0) {
    return;
  }

  const ids = input.images.map((image) => image.mediaAssetId);
  const found = await prisma.mediaAsset.count({ where: { id: { in: ids }, deletedAt: null } });

  if (found !== ids.length) {
    throw new RuleError("Seçilen görsellerden biri bulunamadı.", "images");
  }
}
