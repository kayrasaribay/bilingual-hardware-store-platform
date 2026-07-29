import type { ImportRowStatus, Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db/client";
import { recordAudit } from "@/server/audit/service";
import { requireAdmin } from "@/server/auth/session";
import { createBrand } from "@/server/brands/service";
import { createCategory } from "@/server/categories/service";
import { productSchema, type ProductInput } from "@/server/products/schemas";
import { createProduct, getProductDetail, updateProduct } from "@/server/products/service";
import { RuleError } from "@/server/rule-error";

import { mapHeaders, SPEC_SHEET_NAME, type HeaderMapping } from "./columns";
import {
  normalizedProductKey,
  parseRow,
  toRawRow,
  type ImportOptions,
  type ParsedRow,
  type RawRow,
} from "./rows";
import { MAX_IMPORT_ROWS } from "./constants";
import { readSpreadsheet, type SpreadsheetRejection } from "./spreadsheet";

/**
 * İçe aktarma servisi (şartname 21).
 *
 * İki adımlıdır: önce dosya doğrulanır ve bir iş kaydı üretilir, sonra
 * kullanıcı onayıyla uygulanır. Doğrulama adımında hiçbir ürün, kategori veya
 * marka yazılmaz (şartname 21.6, 21.10).
 *
 * Ürün yazma işlemleri mevcut ürün servisine devredilir; slug, benzersizlik ve
 * yayınlama kuralları orada tek yerde uygulanır.
 */

export type ValidateRejection =
  | SpreadsheetRejection
  | { reason: "missing-columns"; columns: string[] }
  | { reason: "too-many-rows"; limit: number };

export type ValidateResult =
  { accepted: true; jobId: string } | { accepted: false; rejection: ValidateRejection };

/** Satır kaydında saklanan ham veri. */
type StoredRow = {
  cells: RawRow;
  /** İkinci sayfadan gelen teknik özellikler (şartname 21.5). */
  specs: { labelTr: string; labelEn: string; valueTr: string; valueEn: string }[];
};

type ExistingProduct = {
  id: string;
  externalId: string | null;
  sku: string | null;
  nameKey: string;
};

// ---------------------------------------------------------------------------
// Doğrulama (şartname 21.6 adım 1–6)
// ---------------------------------------------------------------------------

export async function validateImportFile(
  file: File,
  options: ImportOptions,
): Promise<ValidateResult> {
  const admin = await requireAdmin();

  const read = await readSpreadsheet(file);

  if (!read.accepted) {
    return { accepted: false, rejection: read.rejection };
  }

  const [sheet, ...otherSheets] = read.sheets;

  if (!sheet) {
    return { accepted: false, rejection: { reason: "no-rows" } };
  }

  const [headerRow = [], ...dataRows] = sheet.rows;
  const mapping = mapHeaders(headerRow);

  if (mapping.missingRequired.length > 0) {
    return {
      accepted: false,
      rejection: { reason: "missing-columns", columns: mapping.missingRequired },
    };
  }

  if (dataRows.length > MAX_IMPORT_ROWS) {
    return { accepted: false, rejection: { reason: "too-many-rows", limit: MAX_IMPORT_ROWS } };
  }

  const specsByKey = readSpecSheet(otherSheets);
  const existing = await loadExistingProducts();
  const catalog = await loadCatalog();

  const seenExternalIds = new Map<string, number>();
  const seenSkus = new Map<string, number>();

  const rows: Prisma.ImportRowResultCreateManyJobInput[] = [];
  let successRows = 0;
  let failedRows = 0;
  let warningRows = 0;

  dataRows.forEach((row, index) => {
    // Başlık satırı 1 numaradır; veri satırları 2'den başlar.
    const rowNumber = index + 2;
    const cells = toRawRow(row, mapping.columns);
    const outcome = parseRow(cells);

    const errors = outcome.ok ? [] : [...outcome.errors];
    const warnings = [...outcome.warnings];
    const parsed = outcome.ok ? outcome.value : null;

    const specs = parsed === null ? [] : lookupSpecs(specsByKey, parsed);
    const stored: StoredRow = { cells, specs };

    if (parsed !== null) {
      // Aynı dosyada tekrar eden dış kimlik / ürün kodu (şartname 21.7).
      if (parsed.externalId !== null) {
        const previous = seenExternalIds.get(parsed.externalId.toLowerCase());

        if (previous !== undefined) {
          errors.push(`Bu dış kimlik ${previous}. satırda da kullanılmış.`);
        } else {
          seenExternalIds.set(parsed.externalId.toLowerCase(), rowNumber);
        }
      }

      if (parsed.sku !== null) {
        const previous = seenSkus.get(parsed.sku.toLowerCase());

        if (previous !== undefined) {
          errors.push(`Bu ürün kodu ${previous}. satırda da kullanılmış.`);
        } else {
          seenSkus.set(parsed.sku.toLowerCase(), rowNumber);
        }
      }

      errors.push(...catalogIssues(parsed, catalog, options, warnings));
    }

    if (errors.length > 0 || parsed === null) {
      failedRows += 1;
      rows.push({
        rowNumber,
        status: "ERROR",
        isWarning: false,
        externalId: parsed?.externalId ?? null,
        sku: parsed?.sku ?? null,
        message: errors.join(" "),
        rawData: stored as unknown as Prisma.InputJsonValue,
      });

      return;
    }

    const match = findExisting(parsed, existing);
    let status: ImportRowStatus = "CREATE";
    let message: string | null = null;

    if (match !== null) {
      if (options.mode === "UPDATE_EXISTING") {
        status = "UPDATE";
        message = "Veritabanında eşleşen ürün bulundu; güncellenecek.";
      } else if (options.mode === "SKIP_DUPLICATES") {
        status = "SKIP";
        message = "Veritabanında eşleşen ürün bulundu; atlanacak.";
      } else {
        failedRows += 1;
        rows.push({
          rowNumber,
          status: "ERROR",
          isWarning: false,
          externalId: parsed.externalId,
          sku: parsed.sku,
          message: "Veritabanında eşleşen ürün var. Seçilen davranış yalnızca yeni ürün ekler.",
          rawData: stored as unknown as Prisma.InputJsonValue,
        });

        return;
      }
    }

    if (warnings.length > 0) {
      warningRows += 1;
      message = [message, ...warnings].filter(Boolean).join(" ");
    }

    if (status !== "SKIP") {
      successRows += 1;
    }

    rows.push({
      rowNumber,
      status,
      isWarning: warnings.length > 0,
      externalId: parsed.externalId,
      sku: parsed.sku,
      message,
      rawData: stored as unknown as Prisma.InputJsonValue,
    });
  });

  const job = await prisma.importJob.create({
    data: {
      status: "VALIDATED",
      originalFilename: file.name.slice(0, 200),
      mode: options.mode,
      options: {
        createMissingCategories: options.createMissingCategories,
        createMissingBrands: options.createMissingBrands,
        // Sütun eşleştirmesi önizlemede gösterilir (şartname 21.6 adım 3).
        matchedColumns: mapping.matched,
        ignoredColumns: mapping.ignored,
      },
      totalRows: dataRows.length,
      successRows,
      failedRows,
      warningRows,
      startedByAdminId: admin.id,
      rows: { createMany: { data: rows } },
    },
    select: { id: true },
  });

  await recordAudit({
    action: "import.validate",
    entityType: "ImportJob",
    entityId: job.id,
    entityLabel: file.name.slice(0, 200),
    after: { toplam: dataRows.length, hatali: failedRows, uyari: warningRows },
  });

  return { accepted: true, jobId: job.id };
}

/** İkinci sayfadaki teknik özellikleri ürün anahtarına göre gruplar (şartname 21.5). */
function readSpecSheet(
  sheets: { name: string; rows: string[][] }[],
): Map<string, StoredRow["specs"]> {
  const grouped = new Map<string, StoredRow["specs"]>();
  const sheet =
    sheets.find((item) => item.name.toLowerCase().includes(SPEC_SHEET_NAME)) ?? sheets[0];

  if (!sheet || sheet.rows.length < 2) {
    return grouped;
  }

  const [headerRow = [], ...dataRows] = sheet.rows;
  const headers = headerRow.map((header) => header.trim().toLowerCase());

  const at = (row: string[], name: string) => {
    const index = headers.indexOf(name);

    return index === -1 ? "" : (row[index] ?? "").trim();
  };

  // Sayfa beklenen sütunları taşımıyorsa yok sayılır.
  if (!headers.includes("label_tr")) {
    return grouped;
  }

  const withOrder = dataRows.map((row) => ({
    key: (at(row, "product_external_id") || at(row, "sku")).toLowerCase(),
    labelTr: at(row, "label_tr"),
    labelEn: at(row, "label_en") || at(row, "label_tr"),
    valueTr: at(row, "value_tr"),
    valueEn: at(row, "value_en") || at(row, "value_tr"),
    sortOrder: Number.parseInt(at(row, "sort_order"), 10),
  }));

  for (const row of withOrder) {
    if (row.key === "" || row.labelTr === "") {
      continue;
    }

    const list = grouped.get(row.key) ?? [];
    list.push({
      labelTr: row.labelTr,
      labelEn: row.labelEn,
      valueTr: row.valueTr,
      valueEn: row.valueEn,
    });
    grouped.set(row.key, list);
  }

  return grouped;
}

function lookupSpecs(
  specsByKey: Map<string, StoredRow["specs"]>,
  parsed: ParsedRow,
): StoredRow["specs"] {
  const byExternalId =
    parsed.externalId === null ? undefined : specsByKey.get(parsed.externalId.toLowerCase());

  if (byExternalId !== undefined) {
    return byExternalId;
  }

  return parsed.sku === null ? [] : (specsByKey.get(parsed.sku.toLowerCase()) ?? []);
}

// ---------------------------------------------------------------------------
// Kategori ve marka çözümleme (şartname 21.7, 21.8)
// ---------------------------------------------------------------------------

type Catalog = {
  categories: { id: string; parentId: string | null; nameTr: string }[];
  brands: { id: string; name: string }[];
};

async function loadCatalog(): Promise<Catalog> {
  const [categories, brands] = await Promise.all([
    prisma.category.findMany({
      where: { archivedAt: null },
      select: { id: true, parentId: true, translations: { select: { locale: true, name: true } } },
    }),
    prisma.brand.findMany({ select: { id: true, name: true } }),
  ]);

  return {
    categories: categories.map((category) => ({
      id: category.id,
      parentId: category.parentId,
      nameTr: category.translations.find((item) => item.locale === "TR")?.name ?? "",
    })),
    brands,
  };
}

function sameName(a: string, b: string): boolean {
  return a.trim().toLocaleLowerCase("tr") === b.trim().toLocaleLowerCase("tr");
}

/** Kategori/marka eşleşmesini denetler; eksikleri seçime göre hata veya uyarı yapar. */
function catalogIssues(
  parsed: ParsedRow,
  catalog: Catalog,
  options: ImportOptions,
  warnings: string[],
): string[] {
  const errors: string[] = [];

  const parent = catalog.categories.find(
    (category) => category.parentId === null && sameName(category.nameTr, parsed.categoryTr),
  );

  if (parent === undefined) {
    if (options.createMissingCategories) {
      warnings.push(
        `"${parsed.categoryTr}" kategorisi oluşturulacak. Yayına almadan önce gözden geçirin.`,
      );
    } else {
      errors.push(`Kategori eşleşmedi: ${parsed.categoryTr}`);
    }
  }

  if (parsed.subcategoryTr !== "") {
    const child = catalog.categories.find(
      (category) => category.parentId !== null && sameName(category.nameTr, parsed.subcategoryTr),
    );

    if (child === undefined) {
      if (options.createMissingCategories) {
        warnings.push(
          `"${parsed.subcategoryTr}" alt kategorisi oluşturulacak. Yayına almadan önce gözden geçirin.`,
        );
      } else {
        errors.push(`Alt kategori eşleşmedi: ${parsed.subcategoryTr}`);
      }
    } else if (parent !== undefined && child.parentId !== parent.id) {
      // Alt kategori ana kategoriyle uyumsuz (şartname 21.7).
      errors.push(
        `"${parsed.subcategoryTr}" alt kategorisi "${parsed.categoryTr}" kategorisine bağlı değil.`,
      );
    }
  }

  if (parsed.brand !== "") {
    const brand = catalog.brands.find((item) => sameName(item.name, parsed.brand));

    if (brand === undefined) {
      if (options.createMissingBrands) {
        warnings.push(`"${parsed.brand}" markası oluşturulacak.`);
      } else {
        errors.push(`Marka bulunamadı: ${parsed.brand}`);
      }
    }
  }

  return errors;
}

// ---------------------------------------------------------------------------
// Tekrar kayıt tespiti (şartname 21.9)
// ---------------------------------------------------------------------------

async function loadExistingProducts(): Promise<ExistingProduct[]> {
  const products = await prisma.product.findMany({
    select: {
      id: true,
      externalId: true,
      sku: true,
      brand: { select: { name: true } },
      category: { select: { translations: { select: { locale: true, name: true } } } },
      translations: { where: { locale: "TR" }, select: { name: true } },
    },
  });

  return products.map((product) => ({
    id: product.id,
    externalId: product.externalId,
    sku: product.sku,
    nameKey: normalizedProductKey(
      product.translations[0]?.name ?? "",
      product.brand?.name ?? "",
      product.category.translations.find((item) => item.locale === "TR")?.name ?? "",
    ),
  }));
}

/** Öncelik sırası: dış kimlik, ürün kodu, normalize ad + marka + kategori. */
function findExisting(parsed: ParsedRow, existing: ExistingProduct[]): ExistingProduct | null {
  if (parsed.externalId !== null) {
    const match = existing.find(
      (item) => item.externalId !== null && sameName(item.externalId, parsed.externalId ?? ""),
    );

    if (match) {
      return match;
    }
  }

  if (parsed.sku !== null) {
    const match = existing.find(
      (item) => item.sku !== null && sameName(item.sku, parsed.sku ?? ""),
    );

    if (match) {
      return match;
    }
  }

  const key = normalizedProductKey(
    parsed.nameTr,
    parsed.brand,
    parsed.subcategoryTr === "" ? parsed.categoryTr : parsed.subcategoryTr,
  );

  return existing.find((item) => item.nameKey === key) ?? null;
}

// ---------------------------------------------------------------------------
// Uygulama (şartname 21.6 adım 7–9)
// ---------------------------------------------------------------------------

export type ApplyResult = { created: number; updated: number; skipped: number; failed: number };

export async function applyImportJob(jobId: string): Promise<ApplyResult> {
  await requireAdmin();

  const job = await prisma.importJob.findUnique({
    where: { id: jobId },
    include: { rows: { orderBy: { rowNumber: "asc" } } },
  });

  if (!job) {
    throw new RuleError("İçe aktarma işi bulunamadı.");
  }

  if (job.status !== "VALIDATED") {
    throw new RuleError("Bu iş zaten sonuçlanmış. Yeni bir dosya yükleyin.");
  }

  const options = readJobOptions(job.options, job.mode);

  // Katalog ve mevcut ürünler bir kez okunur; içe aktarma sırasında oluşan
  // yeni kategori, marka ve ürünler bu bağlama eklenir. Böylece her satır için
  // tablo taranmaz (şartname 21.10).
  const context: ApplyContext = {
    catalog: await loadCatalog(),
    existing: await loadExistingProducts(),
  };

  let created = 0;
  let updated = 0;
  let skipped = 0;
  let failed = 0;

  for (const row of job.rows) {
    if (row.status === "ERROR") {
      failed += 1;
      continue;
    }

    if (row.status === "SKIP") {
      skipped += 1;
      continue;
    }

    const stored = row.rawData as unknown as StoredRow;
    const outcome = parseRow(stored.cells ?? {});

    if (!outcome.ok) {
      failed += 1;
      await markRow(row.id, "ERROR", outcome.errors.join(" "));
      continue;
    }

    try {
      // Satır bazında uygulanır: bir satırın hatası diğerlerini geri almaz,
      // ürün yazımı kendi işleminde atomiktir (şartname 21.10).
      const applied = await applyRow(outcome.value, stored.specs ?? [], options, context);

      if (applied.action === "created") {
        created += 1;
        await markRow(row.id, "CREATED", "Ürün oluşturuldu.");
      } else {
        updated += 1;
        await markRow(row.id, "UPDATED", "Ürün güncellendi.");
      }
    } catch (error) {
      failed += 1;
      await markRow(
        row.id,
        "ERROR",
        error instanceof RuleError || error instanceof Error
          ? error.message.slice(0, 400)
          : "Bilinmeyen hata.",
      );
    }
  }

  await prisma.importJob.update({
    where: { id: jobId },
    data: {
      status: "APPLIED",
      completedAt: new Date(),
      successRows: created + updated,
      failedRows: failed,
    },
  });

  await recordAudit({
    action: "import.apply",
    entityType: "ImportJob",
    entityId: jobId,
    entityLabel: job.originalFilename,
    after: { created, updated, skipped, failed },
  });

  return { created, updated, skipped, failed };
}

async function markRow(id: string, status: ImportRowStatus, message: string): Promise<void> {
  await prisma.importRowResult.update({ where: { id }, data: { status, message } });
}

function readJobOptions(value: unknown, mode: ImportOptions["mode"]): ImportOptions {
  const record = (value ?? {}) as Record<string, unknown>;

  return {
    mode,
    createMissingCategories: record.createMissingCategories === true,
    createMissingBrands: record.createMissingBrands === true,
  };
}

type ApplyContext = {
  catalog: Catalog;
  existing: ExistingProduct[];
};

async function applyRow(
  parsed: ParsedRow,
  sheetSpecs: StoredRow["specs"],
  options: ImportOptions,
  context: ApplyContext,
): Promise<{ action: "created" | "updated" }> {
  const categoryId = await resolveCategoryId(parsed, options, context);
  const brandId = await resolveBrandId(parsed, options, context);

  const match = findExisting(parsed, context.existing);
  const existing = match?.id ?? null;
  const current = existing === null ? null : await getProductDetail(existing);

  // İkinci sayfadaki özellikler satır içi biçimden önceliklidir (şartname 21.5).
  const specifications =
    sheetSpecs.length > 0
      ? sheetSpecs
      : parsed.specifications.length > 0
        ? parsed.specifications
        : (current?.specifications ?? []);

  const base: ProductInput = productSchema.parse({
    // Güncellemede dosyada bulunmayan alanlar korunur.
    nameTr: parsed.nameTr,
    nameEn: parsed.nameEn,
    slugTr: current?.slugTr ?? "",
    slugEn: current?.slugEn ?? "",
    categoryId,
    brandId: brandId ?? "",
    sku: parsed.sku ?? "",
    externalId: parsed.externalId ?? "",
    stockStatus: parsed.stockStatus,
    salesUnit: parsed.salesUnit,
    customUnitTr: parsed.customUnitTr,
    customUnitEn: parsed.customUnitEn,
    shortDescriptionTr: parsed.shortDescriptionTr,
    shortDescriptionEn: parsed.shortDescriptionEn,
    descriptionTr:
      parsed.descriptionTr === "" ? (current?.descriptionTr ?? "") : parsed.descriptionTr,
    descriptionEn:
      parsed.descriptionEn === "" ? (current?.descriptionEn ?? "") : parsed.descriptionEn,
    usageAreasTr:
      parsed.usageAreasTr.length > 0 ? parsed.usageAreasTr : (current?.usageAreasTr ?? []),
    usageAreasEn:
      parsed.usageAreasEn.length > 0 ? parsed.usageAreasEn : (current?.usageAreasEn ?? []),
    seoTitleTr: current?.seoTitleTr ?? "",
    seoTitleEn: current?.seoTitleEn ?? "",
    seoDescriptionTr: current?.seoDescriptionTr ?? "",
    seoDescriptionEn: current?.seoDescriptionEn ?? "",
    // Görseller içe aktarmayla değiştirilmez; mevcut görseller korunur.
    images: current?.images ?? [],
    specifications,
    isFeatured: parsed.isFeatured,
    isActive: parsed.isActive,
    // Yeni ürünler taslak olarak gelir; mevcut ürünün yayın durumu korunur
    // (şartname 18.4 yayınlama doğrulaması).
    publicationStatus: current?.publicationStatus ?? "DRAFT",
    sortOrder: current?.sortOrder ?? 0,
  });

  if (current !== null && existing !== null) {
    await updateProduct(existing, base);
    return { action: "updated" };
  }

  const createdId = await createProduct(base);

  // Sonraki satırların aynı ürünü tekrar oluşturmaması için bağlama eklenir.
  context.existing.push({
    id: createdId,
    externalId: parsed.externalId,
    sku: parsed.sku,
    nameKey: normalizedProductKey(
      parsed.nameTr,
      parsed.brand,
      parsed.subcategoryTr === "" ? parsed.categoryTr : parsed.subcategoryTr,
    ),
  });

  return { action: "created" };
}

async function resolveCategoryId(
  parsed: ParsedRow,
  options: ImportOptions,
  context: ApplyContext,
): Promise<string> {
  const catalog = context.catalog;

  let parent = catalog.categories.find(
    (category) => category.parentId === null && sameName(category.nameTr, parsed.categoryTr),
  );

  if (parent === undefined) {
    if (!options.createMissingCategories) {
      throw new RuleError(`Kategori eşleşmedi: ${parsed.categoryTr}`);
    }

    // Yeni kategoriler pasif oluşturulur; yönetici gözden geçirir (şartname 21.8).
    const id = await createCategory(
      categoryInput(
        parsed.categoryTr,
        parsed.categoryEn === "" ? parsed.categoryTr : parsed.categoryEn,
        null,
      ),
    );

    parent = { id, parentId: null, nameTr: parsed.categoryTr };
    catalog.categories.push(parent);
  }

  if (parsed.subcategoryTr === "") {
    return parent.id;
  }

  const child = catalog.categories.find(
    (category) => category.parentId !== null && sameName(category.nameTr, parsed.subcategoryTr),
  );

  if (child !== undefined) {
    if (child.parentId !== parent.id) {
      throw new RuleError(
        `"${parsed.subcategoryTr}" alt kategorisi "${parsed.categoryTr}" kategorisine bağlı değil.`,
      );
    }

    return child.id;
  }

  if (!options.createMissingCategories) {
    throw new RuleError(`Alt kategori eşleşmedi: ${parsed.subcategoryTr}`);
  }

  const createdId = await createCategory(
    categoryInput(
      parsed.subcategoryTr,
      parsed.subcategoryEn === "" ? parsed.subcategoryTr : parsed.subcategoryEn,
      parent.id,
    ),
  );

  catalog.categories.push({
    id: createdId,
    parentId: parent.id,
    nameTr: parsed.subcategoryTr,
  });

  return createdId;
}

function categoryInput(nameTr: string, nameEn: string, parentId: string | null) {
  return {
    nameTr,
    nameEn,
    slugTr: "",
    slugEn: "",
    parentId,
    shortDescriptionTr: "",
    shortDescriptionEn: "",
    seoTitleTr: "",
    seoTitleEn: "",
    seoDescriptionTr: "",
    seoDescriptionEn: "",
    imageMediaId: null,
    /**
     * Şartname 21.8 yeni kategorilerin taslak veya pasif oluşturulabileceğini
     * söyler ("oluşturulabilir"). Ancak Aşama 6'daki ürün kuralı pasif bir
     * kategoriye ürün bağlanmasını engeller; bu yüzden kategori aktif
     * oluşturulur. Ürünler taslak geldiği için içerik yine de kendiliğinden
     * yayına çıkmaz ve önizlemede yönetici uyarılır.
     */
    isActive: true,
    showOnHome: false,
    sortOrder: 0,
  };
}

async function resolveBrandId(
  parsed: ParsedRow,
  options: ImportOptions,
  context: ApplyContext,
): Promise<string | null> {
  if (parsed.brand === "") {
    return null;
  }

  const brand = context.catalog.brands.find((item) => sameName(item.name, parsed.brand));

  if (brand !== undefined) {
    return brand.id;
  }

  if (!options.createMissingBrands) {
    throw new RuleError(`Marka bulunamadı: ${parsed.brand}`);
  }

  const createdId = await createBrand({
    name: parsed.brand,
    slug: "",
    websiteUrl: null,
    descriptionTr: "",
    descriptionEn: "",
    logoMediaId: null,
    isActive: true,
    sortOrder: 0,
  });

  context.catalog.brands.push({ id: createdId, name: parsed.brand });

  return createdId;
}

// ---------------------------------------------------------------------------
// Okuma ve raporlama
// ---------------------------------------------------------------------------

export async function cancelImportJob(jobId: string): Promise<void> {
  await requireAdmin();

  const job = await prisma.importJob.findUnique({ where: { id: jobId }, select: { status: true } });

  if (!job) {
    throw new RuleError("İçe aktarma işi bulunamadı.");
  }

  if (job.status !== "VALIDATED") {
    throw new RuleError("Yalnızca onay bekleyen işler iptal edilebilir.");
  }

  await prisma.importJob.update({
    where: { id: jobId },
    data: { status: "CANCELLED", completedAt: new Date() },
  });

  await recordAudit({ action: "import.cancel", entityType: "ImportJob", entityId: jobId });
}

export async function listImportJobs(limit = 20) {
  await requireAdmin();

  return prisma.importJob.findMany({
    orderBy: { startedAt: "desc" },
    take: limit,
    include: { startedByAdmin: { select: { fullName: true } } },
  });
}

/** Önizleme ve sonuç ekranı için iş kaydı ile satırları döndürür. */
export async function getImportJob(jobId: string, rowLimit = 200) {
  await requireAdmin();

  const job = await prisma.importJob.findUnique({
    where: { id: jobId },
    include: {
      startedByAdmin: { select: { fullName: true } },
      rows: { orderBy: [{ status: "asc" }, { rowNumber: "asc" }], take: rowLimit },
    },
  });

  if (!job) {
    return null;
  }

  const counts = await prisma.importRowResult.groupBy({
    by: ["status"],
    where: { importJobId: jobId },
    _count: { _all: true },
  });

  return {
    job,
    counts: Object.fromEntries(counts.map((row) => [row.status, row._count._all])) as Partial<
      Record<ImportRowStatus, number>
    >,
  };
}

export type ImportJobView = NonNullable<Awaited<ReturnType<typeof getImportJob>>>;

export type StoredColumnMapping = {
  matched: { key: string; header: string }[];
  ignored: string[];
};

/** İş kaydındaki sütun eşleştirmesini okur (şartname 21.6 adım 3). */
export function readColumnMapping(value: unknown): StoredColumnMapping {
  const record = (value ?? {}) as Record<string, unknown>;
  const matched = Array.isArray(record.matchedColumns) ? record.matchedColumns : [];
  const ignored = Array.isArray(record.ignoredColumns) ? record.ignoredColumns : [];

  return {
    matched: matched.filter(
      (item): item is { key: string; header: string } =>
        typeof item === "object" &&
        item !== null &&
        typeof (item as { key?: unknown }).key === "string" &&
        typeof (item as { header?: unknown }).header === "string",
    ),
    ignored: ignored.filter((item): item is string => typeof item === "string"),
  };
}

/** Sonuç/hata raporu (şartname 21.6 adım 10). */
export async function buildImportReportRows(jobId: string): Promise<string[][]> {
  await requireAdmin();

  const rows = await prisma.importRowResult.findMany({
    where: { importJobId: jobId },
    orderBy: { rowNumber: "asc" },
  });

  const header = ["satir", "durum", "uyari", "external_id", "sku", "aciklama"];

  return [
    header,
    ...rows.map((row) => [
      String(row.rowNumber),
      row.status,
      row.isWarning ? "evet" : "hayir",
      row.externalId ?? "",
      row.sku ?? "",
      row.message ?? "",
    ]),
  ];
}
