import writeXlsxFile from "write-excel-file/node";

import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db/client";
import { recordAudit } from "@/server/audit/service";
import { requireAdmin } from "@/server/auth/session";
import { IMPORT_COLUMNS } from "@/server/import/columns";
import { toCsv } from "@/server/import/spreadsheet";
import type { ProductFilters } from "@/server/products/service";

/**
 * Ürün dışa aktarma (şartname 22).
 *
 * Çıktı, içe aktarma şablonuyla aynı sütunları aynı sırada taşır; böylece
 * dosya düzenlenip yeniden içe aktarılabilir. Stok durumu ve satış birimi
 * makine tarafından okunabilir enum değerleriyle yazılır.
 */

export const EXPORT_FORMATS = ["csv", "xlsx"] as const;

export type ExportFormat = (typeof EXPORT_FORMATS)[number];

export type ExportScope =
  | { kind: "all" }
  | { kind: "filtered"; filters: ProductFilters }
  | { kind: "selected"; ids: string[] };

/** Bir dışa aktarmada yazılabilecek en fazla ürün (şartname 22: sunucuyu kilitlememeli). */
export const MAX_EXPORT_ROWS = 5000;

const COLUMN_KEYS = IMPORT_COLUMNS.map((column) => column.key);

function buildWhere(scope: ExportScope): Prisma.ProductWhereInput {
  if (scope.kind === "selected") {
    return { id: { in: scope.ids } };
  }

  if (scope.kind === "all") {
    return {};
  }

  const { filters } = scope;
  const where: Prisma.ProductWhereInput = {};

  if (filters.categoryId !== null) where.categoryId = filters.categoryId;
  if (filters.brandId !== null) where.brandId = filters.brandId;
  if (filters.publicationStatus !== null) where.publicationStatus = filters.publicationStatus;
  if (filters.stockStatus !== null) where.stockStatus = filters.stockStatus;

  if (filters.search !== "") {
    where.OR = [
      { translations: { some: { name: { contains: filters.search, mode: "insensitive" } } } },
      { sku: { contains: filters.search, mode: "insensitive" } },
      { brand: { name: { contains: filters.search, mode: "insensitive" } } },
    ];
  }

  return where;
}

/** Dışa aktarılacak satırları üretir; ilk satır başlıktır. */
export async function buildExportRows(scope: ExportScope): Promise<string[][]> {
  await requireAdmin();

  const products = await prisma.product.findMany({
    where: buildWhere(scope),
    orderBy: { createdAt: "asc" },
    take: MAX_EXPORT_ROWS,
    include: {
      translations: true,
      brand: { select: { name: true } },
      category: {
        select: {
          parentId: true,
          translations: { select: { locale: true, name: true } },
          parent: { select: { translations: { select: { locale: true, name: true } } } },
        },
      },
      specifications: { orderBy: { sortOrder: "asc" } },
      images: {
        orderBy: { sortOrder: "asc" },
        select: { mediaAsset: { select: { originalFilename: true } } },
      },
    },
  });

  await recordAudit({
    action: "export.products",
    entityType: "Product",
    after: { kapsam: scope.kind, adet: products.length },
  });

  const rows = products.map((product) => {
    const tr = product.translations.find((item) => item.locale === "TR");
    const en = product.translations.find((item) => item.locale === "EN");

    const categoryName = (locale: "TR" | "EN") =>
      product.category.translations.find((item) => item.locale === locale)?.name ?? "";
    const parentName = (locale: "TR" | "EN") =>
      product.category.parent?.translations.find((item) => item.locale === locale)?.name ?? "";

    // Ürün alt kategorideyse ana kategori üst kayıttan gelir.
    const isChild = product.category.parentId !== null;

    const values: Record<string, string> = {
      external_id: product.externalId ?? "",
      sku: product.sku ?? "",
      name_tr: tr?.name ?? "",
      name_en: en?.name ?? "",
      category_tr: isChild ? parentName("TR") : categoryName("TR"),
      category_en: isChild ? parentName("EN") : categoryName("EN"),
      subcategory_tr: isChild ? categoryName("TR") : "",
      subcategory_en: isChild ? categoryName("EN") : "",
      brand: product.brand?.name ?? "",
      short_description_tr: tr?.shortDescription ?? "",
      short_description_en: en?.shortDescription ?? "",
      description_tr: tr?.description ?? "",
      description_en: en?.description ?? "",
      stock_status: product.stockStatus,
      sales_unit: product.salesUnit,
      custom_unit_tr: product.customUnitTr ?? "",
      custom_unit_en: product.customUnitEn ?? "",
      featured: product.isFeatured ? "true" : "false",
      active: product.isActive ? "true" : "false",
      usage_areas_tr: (tr?.usageAreas ?? []).join("|"),
      usage_areas_en: (en?.usageAreas ?? []).join("|"),
      technical_specs: product.specifications
        .map((row) => `${row.labelTr}=${row.valueTr}`)
        .join("|"),
      image_filenames: product.images.map((image) => image.mediaAsset.originalFilename).join("|"),
    };

    return COLUMN_KEYS.map((key) => values[key] ?? "");
  });

  return [COLUMN_KEYS, ...rows];
}

export async function buildExportCsv(scope: ExportScope): Promise<string> {
  return toCsv(await buildExportRows(scope));
}

export async function buildExportXlsx(scope: ExportScope): Promise<Buffer> {
  const rows = await buildExportRows(scope);

  return writeXlsxFile([
    {
      sheet: "urunler",
      data: rows.map((row) =>
        row.map((value) => ({ value, type: String as unknown as StringConstructor })),
      ),
    },
  ]).toBuffer();
}
