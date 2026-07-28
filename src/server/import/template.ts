import writeXlsxFile from "write-excel-file/node";

import { IMPORT_COLUMNS, SPEC_SHEET_COLUMNS, SPEC_SHEET_NAME } from "./columns";
import { toCsv } from "./spreadsheet";

/**
 * İçe aktarma şablonu (şartname 21.3).
 *
 * Şablonda başlık satırı, bir örnek satır ve sütun açıklamalarını içeren ayrı
 * bir sayfa bulunur. Teknik özellikler için ikinci sayfa da eklenir
 * (şartname 21.5).
 */

const HEADERS = IMPORT_COLUMNS.map((column) => column.key);
const SAMPLE = IMPORT_COLUMNS.map((column) => column.sample);

const REQUIREMENT_LABELS = {
  required: "Evet",
  optional: "Hayır",
  conditional: "Koşullu",
} as const;

/** CSV şablonu yalnızca ana sayfayı taşır. */
export function buildTemplateCsv(): string {
  return toCsv([HEADERS, SAMPLE]);
}

function textCells(values: string[]) {
  return values.map((value) => ({ value, type: String as unknown as StringConstructor }));
}

export async function buildTemplateXlsx(): Promise<Buffer> {
  const products = [textCells(HEADERS), textCells(SAMPLE)];

  const specs = [
    textCells([...SPEC_SHEET_COLUMNS]),
    textCells(["URN-1001", "PVC-100-3M", "Çap", "Diameter", "100 mm", "100 mm", "0"]),
  ];

  const help = [
    textCells(["sutun", "zorunlu", "aciklama"]),
    ...IMPORT_COLUMNS.map((column) =>
      textCells([column.key, REQUIREMENT_LABELS[column.requirement], column.description]),
    ),
  ];

  return writeXlsxFile([
    { sheet: "urunler", data: products },
    { sheet: SPEC_SHEET_NAME, data: specs },
    { sheet: "aciklama", data: help },
  ]).toBuffer();
}
