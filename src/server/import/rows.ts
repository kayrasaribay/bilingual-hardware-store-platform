import { z } from "zod";

import { SALES_UNITS, STOCK_STATUSES } from "@/server/products/schemas";

import { IMPORT_COLUMNS } from "./columns";

/**
 * Satır çözümleme ve doğrulama (şartname 21.4, 21.7).
 *
 * Bu dosyada veritabanına bakılmaz: yalnızca dosyadan okunabilen kurallar
 * denetlenir. Kategori, marka ve tekrar kayıt denetimleri servis katmanındadır.
 */

export type RawRow = Record<string, string>;

export type ParsedRow = {
  externalId: string | null;
  sku: string | null;
  nameTr: string;
  nameEn: string;
  categoryTr: string;
  categoryEn: string;
  subcategoryTr: string;
  subcategoryEn: string;
  brand: string;
  shortDescriptionTr: string;
  shortDescriptionEn: string;
  descriptionTr: string;
  descriptionEn: string;
  stockStatus: (typeof STOCK_STATUSES)[number];
  salesUnit: (typeof SALES_UNITS)[number];
  customUnitTr: string;
  customUnitEn: string;
  isFeatured: boolean;
  isActive: boolean;
  usageAreasTr: string[];
  usageAreasEn: string[];
  specifications: { labelTr: string; labelEn: string; valueTr: string; valueEn: string }[];
  imageFilenames: string[];
};

export type RowOutcome =
  | { ok: true; value: ParsedRow; warnings: string[] }
  | { ok: false; errors: string[]; warnings: string[] };

/** İçe aktarma seçenekleri (şartname 21.8, 21.9). */
export const importOptionsSchema = z.object({
  mode: z.enum(["UPDATE_EXISTING", "SKIP_DUPLICATES", "CREATE_ONLY"], {
    message: "Tekrar kayıt davranışı seçilmelidir.",
  }),
  createMissingCategories: z.boolean(),
  createMissingBrands: z.boolean(),
});

export type ImportOptions = z.infer<typeof importOptionsSchema>;

export const DUPLICATE_MODE_LABELS: Record<ImportOptions["mode"], string> = {
  UPDATE_EXISTING: "Mevcut kaydı güncelle",
  SKIP_DUPLICATES: "Tekrar kaydı atla",
  CREATE_ONLY: "Sadece yeni ürünleri ekle",
};

export const DUPLICATE_MODE_HINTS: Record<ImportOptions["mode"], string> = {
  UPDATE_EXISTING: "Eşleşen ürünler güncellenir, yeni ürünler oluşturulur.",
  SKIP_DUPLICATES: "Eşleşen ürünlere dokunulmaz, yalnızca yeni ürünler eklenir.",
  CREATE_ONLY: "Eşleşen ürünler hata olarak raporlanır; hiçbir ürün güncellenmez.",
};

const TRUE_VALUES = new Set(["true", "1", "evet", "yes", "e", "y", "x", "dogru", "doğru", "var"]);
const FALSE_VALUES = new Set(["false", "0", "hayir", "hayır", "no", "h", "n", "yanlis", "yanlış"]);

/** Boolean sütunları; tanınmayan değer hata üretir (şartname 21.7). */
export function parseBoolean(
  value: string,
  fallback: boolean,
): { ok: true; value: boolean } | { ok: false } {
  const normalized = value.trim().toLocaleLowerCase("tr");

  if (normalized === "") {
    return { ok: true, value: fallback };
  }

  if (TRUE_VALUES.has(normalized)) {
    return { ok: true, value: true };
  }

  if (FALSE_VALUES.has(normalized)) {
    return { ok: true, value: false };
  }

  return { ok: false };
}

/** `|` ile ayrılmış listeler (şartname 21.4). */
export function parseList(value: string): string[] {
  return value
    .split("|")
    .map((item) => item.trim())
    .filter((item) => item !== "");
}

/**
 * Ürün sayfasındaki basit teknik özellik biçimi (şartname 21.5, 1. yaklaşım):
 * `Etiket=Değer` çiftleri `|` ile ayrılır.
 */
export function parseInlineSpecifications(
  value: string,
): { labelTr: string; labelEn: string; valueTr: string; valueEn: string }[] {
  return parseList(value)
    .map((pair) => {
      const separator = pair.indexOf("=");

      if (separator === -1) {
        return null;
      }

      const label = pair.slice(0, separator).trim();
      const cell = pair.slice(separator + 1).trim();

      if (label === "") {
        return null;
      }

      // Basit biçim tek dil taşır; İngilizce alanlar aynı değerle doldurulur ki
      // İngilizce ürün sayfasında boş satır görünmesin (şartname 20.3).
      return { labelTr: label, labelEn: label, valueTr: cell, valueEn: cell };
    })
    .filter((row): row is NonNullable<typeof row> => row !== null);
}

function cell(raw: RawRow, key: string): string {
  return (raw[key] ?? "").trim();
}

/** Satırın dosyadan okunabilen tüm kurallarını denetler. */
export function parseRow(raw: RawRow): RowOutcome {
  const errors: string[] = [];
  const warnings: string[] = [];

  const nameTr = cell(raw, "name_tr");
  const nameEn = cell(raw, "name_en");
  const shortDescriptionTr = cell(raw, "short_description_tr");
  const shortDescriptionEn = cell(raw, "short_description_en");
  const categoryTr = cell(raw, "category_tr");

  if (nameTr === "") errors.push("Türkçe ürün adı boş olamaz.");
  if (shortDescriptionTr === "") errors.push("Türkçe kısa açıklama boş olamaz.");
  if (categoryTr === "") errors.push("Kategori boş olamaz.");

  // İngilizce zorunlu içerik eksik (şartname 21.7).
  if (nameEn === "") errors.push("İngilizce ürün adı boş olamaz.");
  if (shortDescriptionEn === "") errors.push("İngilizce kısa açıklama boş olamaz.");

  const stockRaw = cell(raw, "stock_status").toUpperCase();
  const unitRaw = cell(raw, "sales_unit").toUpperCase();

  const stockStatus = (STOCK_STATUSES as readonly string[]).includes(stockRaw)
    ? (stockRaw as (typeof STOCK_STATUSES)[number])
    : null;
  const salesUnit = (SALES_UNITS as readonly string[]).includes(unitRaw)
    ? (unitRaw as (typeof SALES_UNITS)[number])
    : null;

  if (stockStatus === null) {
    errors.push(
      stockRaw === ""
        ? "Stok durumu boş olamaz."
        : `Bilinmeyen stok durumu: ${stockRaw}. İzin verilenler: ${STOCK_STATUSES.join(", ")}.`,
    );
  }

  if (salesUnit === null) {
    errors.push(
      unitRaw === ""
        ? "Satış birimi boş olamaz."
        : `Bilinmeyen satış birimi: ${unitRaw}. İzin verilenler: ${SALES_UNITS.join(", ")}.`,
    );
  }

  const customUnitTr = cell(raw, "custom_unit_tr");
  const customUnitEn = cell(raw, "custom_unit_en");

  // Koşullu zorunluluk (şartname 21.4, 30.2).
  if (salesUnit === "OTHER") {
    if (customUnitTr === "")
      errors.push("Satış birimi OTHER olduğunda Türkçe birim adı zorunludur.");
    if (customUnitEn === "")
      errors.push("Satış birimi OTHER olduğunda İngilizce birim adı zorunludur.");
  }

  const featured = parseBoolean(cell(raw, "featured"), false);
  const active = parseBoolean(cell(raw, "active"), true);

  if (!featured.ok) errors.push(`Geçersiz "featured" değeri: ${cell(raw, "featured")}`);
  if (!active.ok) errors.push(`Geçersiz "active" değeri: ${cell(raw, "active")}`);

  const subcategoryTr = cell(raw, "subcategory_tr");
  const subcategoryEn = cell(raw, "subcategory_en");

  if (subcategoryTr === "" && subcategoryEn !== "") {
    errors.push("Alt kategori İngilizce adı verilmiş ama Türkçe adı boş.");
  }

  const imageFilenames = parseList(cell(raw, "image_filenames"));

  // Görsel eşleştirme ZIP yüklemesiyle yapılır; bu sürümde yalnızca uyarılır
  // (şartname 21.11, P1).
  if (imageFilenames.length > 0) {
    warnings.push(
      `${imageFilenames.length} görsel adı bulundu ancak görsel eşleştirme bu sürümde yapılmıyor.`,
    );
  }

  const specifications = parseInlineSpecifications(cell(raw, "technical_specs"));

  if (cell(raw, "technical_specs") !== "" && specifications.length === 0) {
    warnings.push('Teknik özellikler okunamadı. Beklenen biçim: "Etiket=Değer|Etiket=Değer".');
  }

  if (
    errors.length > 0 ||
    stockStatus === null ||
    salesUnit === null ||
    !featured.ok ||
    !active.ok
  ) {
    return { ok: false, errors, warnings };
  }

  return {
    ok: true,
    warnings,
    value: {
      externalId: cell(raw, "external_id") === "" ? null : cell(raw, "external_id"),
      sku: cell(raw, "sku") === "" ? null : cell(raw, "sku"),
      nameTr,
      nameEn,
      categoryTr,
      categoryEn: cell(raw, "category_en"),
      subcategoryTr,
      subcategoryEn,
      brand: cell(raw, "brand"),
      shortDescriptionTr,
      shortDescriptionEn,
      descriptionTr: cell(raw, "description_tr"),
      descriptionEn: cell(raw, "description_en"),
      stockStatus,
      salesUnit,
      customUnitTr,
      customUnitEn,
      isFeatured: featured.value,
      isActive: active.value,
      usageAreasTr: parseList(cell(raw, "usage_areas_tr")),
      usageAreasEn: parseList(cell(raw, "usage_areas_en")),
      specifications,
      imageFilenames,
    },
  };
}

/** Satırı sütun eşleştirmesine göre nesneye çevirir. */
export function toRawRow(row: string[], columns: Record<string, number>): RawRow {
  const raw: RawRow = {};

  for (const column of IMPORT_COLUMNS) {
    const index = columns[column.key];

    raw[column.key] = index === undefined ? "" : (row[index] ?? "");
  }

  return raw;
}

/** Ad + marka + kategoriden üretilen karşılaştırma anahtarı (şartname 21.9). */
export function normalizedProductKey(name: string, brand: string, category: string): string {
  const normalize = (value: string) => value.trim().toLocaleLowerCase("tr").replace(/\s+/g, " ");

  return [normalize(name), normalize(brand), normalize(category)].join("|");
}
