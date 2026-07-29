import { NextResponse } from "next/server";

import { requireAdminForApi } from "@/server/auth/api-guard";

import { toCsv } from "@/server/import/spreadsheet";
import { buildImportReportRows } from "@/server/import/service";

/**
 * İçe aktarma sonuç ve hata raporu (şartname 21.6 adım 10, 21.10).
 *
 * Başarılı ve başarısız satırlar aynı raporda durum sütunuyla ayrılır.
 * Yetkilendirme servis katmanında doğrulanır (şartname 27.3).
 */
export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const guard = await requireAdminForApi();

  if ("response" in guard) {
    return guard.response;
  }

  const { id } = await context.params;

  const rows = await buildImportReportRows(id);

  if (rows.length <= 1) {
    return NextResponse.json({ code: "NOT_FOUND", message: "Rapor bulunamadı." }, { status: 404 });
  }

  return new NextResponse(`﻿${toCsv(rows)}`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="ice-aktarma-raporu-${id.slice(0, 8)}.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}
