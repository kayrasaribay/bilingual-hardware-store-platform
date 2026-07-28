import readXlsxFile from "read-excel-file/node";

import { MAX_IMPORT_MB } from "./constants";

/**
 * Dosya okuma katmanı (şartname 21.2).
 *
 * Desteklenen biçimler `.xlsx` ve `.csv`. Okuma sonucu her zaman metin
 * hücrelerinden oluşan bir tablodur; doğrulama sonraki katmanda yapılır.
 * `.xls` şartnamede zorunlu değildir ve açık bir uyarı ile reddedilir.
 */

export type SheetTable = {
  name: string;
  rows: string[][];
};

export type SpreadsheetRejection =
  | { reason: "empty" }
  | { reason: "too-large"; limitMb: number }
  | { reason: "unsupported"; filename: string }
  | { reason: "unreadable"; message: string }
  | { reason: "no-rows" };

export type SpreadsheetResult =
  { accepted: true; sheets: SheetTable[] } | { accepted: false; rejection: SpreadsheetRejection };

function extensionOf(filename: string): string {
  const parts = filename.toLowerCase().split(".");

  return parts.length > 1 ? (parts.pop() ?? "") : "";
}

/**
 * Hücre değerini metne çevirir.
 *
 * Excel sayıları ve tarihleri metin olmayan türlerde döndürebilir; içe
 * aktarma tüm alanları metin olarak doğruladığı için burada sadeleştirilir.
 */
function toText(value: unknown): string {
  if (value === null || value === undefined) {
    return "";
  }

  if (value instanceof Date) {
    return value.toISOString().slice(0, 10);
  }

  if (typeof value === "boolean") {
    return value ? "true" : "false";
  }

  return String(value).trim();
}

/**
 * CSV çözümleyici (RFC 4180).
 *
 * Tırnak içindeki ayırıcı ve satır sonları korunur, iki tırnak tek tırnağa
 * dönüşür. Ayırıcı ilk satıra bakılarak seçilir: Türkçe Excel çıktıları
 * genellikle noktalı virgül kullanır.
 */
export function parseCsv(content: string): string[][] {
  // BOM temizlenir; aksi halde ilk başlık eşleşmez.
  const text = content.replace(/^﻿/, "").replace(/\r\n?/g, "\n");
  const delimiter = detectDelimiter(text);

  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;

  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];

    if (inQuotes) {
      if (character === '"') {
        if (text[index + 1] === '"') {
          cell += '"';
          index += 1;
        } else {
          inQuotes = false;
        }
      } else {
        cell += character;
      }

      continue;
    }

    if (character === '"' && cell.trim() === "") {
      inQuotes = true;
      cell = "";
      continue;
    }

    if (character === delimiter) {
      row.push(cell.trim());
      cell = "";
      continue;
    }

    if (character === "\n") {
      row.push(cell.trim());
      rows.push(row);
      row = [];
      cell = "";
      continue;
    }

    cell += character;
  }

  if (cell !== "" || row.length > 0) {
    row.push(cell.trim());
    rows.push(row);
  }

  // Tamamen boş satırlar atılır.
  return rows.filter((columns) => columns.some((value) => value !== ""));
}

/** İlk satırda hangi ayırıcının daha çok geçtiğine bakılır. */
function detectDelimiter(text: string): string {
  const firstLine = text.split("\n")[0] ?? "";
  const semicolons = (firstLine.match(/;/g) ?? []).length;
  const commas = (firstLine.match(/,/g) ?? []).length;
  const tabs = (firstLine.match(/\t/g) ?? []).length;

  if (tabs > semicolons && tabs > commas) {
    return "\t";
  }

  return semicolons > commas ? ";" : ",";
}

/** Yüklenen dosyayı okur ve sayfalara çevirir. */
export async function readSpreadsheet(file: File): Promise<SpreadsheetResult> {
  if (file.size === 0) {
    return { accepted: false, rejection: { reason: "empty" } };
  }

  if (file.size > MAX_IMPORT_MB * 1024 * 1024) {
    return { accepted: false, rejection: { reason: "too-large", limitMb: MAX_IMPORT_MB } };
  }

  const extension = extensionOf(file.name);

  if (extension !== "csv" && extension !== "xlsx") {
    return { accepted: false, rejection: { reason: "unsupported", filename: file.name } };
  }

  let sheets: SheetTable[];

  try {
    if (extension === "csv") {
      const content = Buffer.from(await file.arrayBuffer()).toString("utf8");
      sheets = [{ name: "csv", rows: parseCsv(content) }];
    } else {
      const buffer = Buffer.from(await file.arrayBuffer());
      const parsed = await readXlsxFile(buffer);

      sheets = parsed.map((sheet) => ({
        name: sheet.sheet,
        rows: sheet.data
          .map((row) => row.map(toText))
          .filter((row) => row.some((value) => value !== "")),
      }));
    }
  } catch (error) {
    return {
      accepted: false,
      rejection: {
        reason: "unreadable",
        message: error instanceof Error ? error.message.slice(0, 200) : "Bilinmeyen hata",
      },
    };
  }

  if (sheets.length === 0 || (sheets[0]?.rows.length ?? 0) < 2) {
    return { accepted: false, rejection: { reason: "no-rows" } };
  }

  return { accepted: true, sheets };
}

/** CSV çıktısı üretir; hücreler her zaman tırnaklanır. */
export function toCsv(rows: (string | null)[][]): string {
  return rows
    .map((row) => row.map((cell) => `"${(cell ?? "").replace(/"/g, '""')}"`).join(","))
    .join("\r\n");
}
