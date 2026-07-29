import "dotenv/config";

import { writeFileSync } from "node:fs";

import { buildTemplateCsv, buildTemplateXlsx } from "../src/server/import/template";
import { IMPORT_COLUMNS } from "../src/server/import/columns";
import { toCsv } from "../src/server/import/spreadsheet";

/**
 * Belgelerdeki örnek içe aktarma dosyalarını üretir (şartname 49).
 *
 * Şablon uygulamanın kendi üreticisinden gelir; böylece sütunlar koddan
 * ayrışamaz. Örnek satırlar jeneriktir ve gerçek işletme bilgisi içermez.
 */
const SAMPLE_ROWS: Record<string, string>[] = [
  {
    external_id: "ORNEK-1001",
    sku: "PVC-100-3M",
    name_tr: "PVC Atık Su Borusu 100 mm",
    name_en: "PVC Waste Pipe 100 mm",
    category_tr: "Tesisat",
    category_en: "Plumbing",
    subcategory_tr: "Atık Su Boruları",
    subcategory_en: "Waste Pipes",
    brand: "Örnek Marka",
    short_description_tr: "Dayanıklı PVC atık su borusu.",
    short_description_en: "Durable PVC waste pipe.",
    stock_status: "IN_STOCK",
    sales_unit: "PIECE",
    featured: "true",
    active: "true",
    usage_areas_tr: "Bina tesisatı|Altyapı",
    usage_areas_en: "Building plumbing|Infrastructure",
    technical_specs: "Çap=100 mm|Uzunluk=3 m",
  },
  {
    external_id: "ORNEK-1002",
    sku: "BOYA-IC-15L",
    name_tr: "İç Cephe Silikonlu Boya 15 L",
    name_en: "Interior Silicone Paint 15 L",
    category_tr: "Boya",
    category_en: "Paint",
    short_description_tr: "Silinebilir iç cephe boyası.",
    short_description_en: "Washable interior wall paint.",
    stock_status: "LIMITED_STOCK",
    sales_unit: "BOX",
    active: "true",
    technical_specs: "Hacim=15 L|Kaplama=40 m²",
  },
  {
    external_id: "ORNEK-1003",
    sku: "KABLO-3X25",
    name_tr: "NYA Kablo 3x2,5 mm²",
    name_en: "NYA Cable 3x2.5 mm²",
    category_tr: "Elektrik",
    category_en: "Electrical",
    short_description_tr: "Bina içi elektrik tesisatı kablosu.",
    short_description_en: "Indoor electrical installation cable.",
    stock_status: "IN_STOCK",
    sales_unit: "METER",
    active: "true",
  },
];

const keys = IMPORT_COLUMNS.map((column) => column.key);
const rows = [keys, ...SAMPLE_ROWS.map((row) => keys.map((key) => row[key] ?? ""))];

async function main(): Promise<void> {
  const writeXlsxFile = (await import("write-excel-file/node")).default;

  writeFileSync("docs/ornek-dosyalar/urun-ice-aktarma-sablonu.csv", `﻿${buildTemplateCsv()}`);
  writeFileSync("docs/ornek-dosyalar/ornek-urunler.csv", `﻿${toCsv(rows)}`);
  writeFileSync("docs/ornek-dosyalar/urun-ice-aktarma-sablonu.xlsx", await buildTemplateXlsx());

  await writeXlsxFile([
    {
      sheet: "urunler",
      data: rows.map((row) =>
        row.map((value) => ({ value, type: String as unknown as StringConstructor })),
      ),
    },
  ]).toFile("docs/ornek-dosyalar/ornek-urunler.xlsx");

  console.log("Örnek dosyalar üretildi.");
}

void main();
