import { NextResponse } from "next/server";

import { requireAdminForApi } from "@/server/auth/api-guard";

import { buildExportCsv, buildExportXlsx, type ExportScope } from "@/server/export/service";
import { PUBLICATION_STATUSES, STOCK_STATUSES } from "@/server/products/schemas";
import { PRODUCT_SORTS, type ProductSort } from "@/server/products/constants";

/**
 * Ürün dışa aktarma ucu (şartname 22).
 *
 * Kapsam üç biçimde verilebilir: tüm ürünler, filtrelenmiş ürünler veya
 * `secili` parametresiyle seçili ürünler. Yetkilendirme servis katmanında
 * doğrulanır (şartname 27.3).
 */
function oneOf<T extends string>(value: string, allowed: readonly T[]): T | null {
  return (allowed as readonly string[]).includes(value) ? (value as T) : null;
}

export async function GET(request: Request) {
  const guard = await requireAdminForApi();

  if ("response" in guard) {
    return guard.response;
  }

  const params = new URL(request.url).searchParams;
  const format = params.get("bicim") === "csv" ? "csv" : "xlsx";

  const selected = params
    .getAll("secili")
    .flatMap((value) => value.split(","))
    .map((value) => value.trim())
    .filter((value) => value !== "");

  const search = (params.get("arama") ?? "").trim();
  const categoryId = (params.get("kategori") ?? "").trim();
  const brandId = (params.get("marka") ?? "").trim();
  const publicationStatus = oneOf((params.get("durum") ?? "").trim(), PUBLICATION_STATUSES);
  const stockStatus = oneOf((params.get("stok") ?? "").trim(), STOCK_STATUSES);

  const hasFilters =
    search !== "" ||
    categoryId !== "" ||
    brandId !== "" ||
    publicationStatus !== null ||
    stockStatus !== null;

  const scope: ExportScope =
    selected.length > 0
      ? { kind: "selected", ids: selected }
      : hasFilters
        ? {
            kind: "filtered",
            filters: {
              search,
              categoryId: categoryId === "" ? null : categoryId,
              brandId: brandId === "" ? null : brandId,
              publicationStatus,
              stockStatus,
              sort:
                oneOf<ProductSort>((params.get("sirala") ?? "").trim(), PRODUCT_SORTS) ?? "guncel",
              page: 1,
            },
          }
        : { kind: "all" };

  const date = new Date().toISOString().slice(0, 10);

  if (format === "csv") {
    // Excel'in Türkçe karakterleri doğru okuması için BOM eklenir.
    return new NextResponse(`﻿${await buildExportCsv(scope)}`, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="urunler-${date}.csv"`,
        "Cache-Control": "private, no-store",
      },
    });
  }

  const buffer = await buildExportXlsx(scope);

  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="urunler-${date}.xlsx"`,
      "Cache-Control": "private, no-store",
    },
  });
}
