import { NextResponse } from "next/server";

import { requireAdminForApi } from "@/server/auth/api-guard";
import { buildTemplateCsv, buildTemplateXlsx } from "@/server/import/template";

/**
 * İçe aktarma şablonu indirme (şartname 21.3).
 * Yetkilendirme her istekte ayrıca doğrulanır (şartname 27.3).
 */
export async function GET(request: Request) {
  const guard = await requireAdminForApi();

  if ("response" in guard) {
    return guard.response;
  }

  const format = new URL(request.url).searchParams.get("format") === "csv" ? "csv" : "xlsx";

  if (format === "csv") {
    // Excel'in Türkçe karakterleri doğru okuması için BOM eklenir.
    return new NextResponse(`﻿${buildTemplateCsv()}`, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="urun-ice-aktarma-sablonu.csv"',
        "Cache-Control": "private, no-store",
      },
    });
  }

  const buffer = await buildTemplateXlsx();

  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="urun-ice-aktarma-sablonu.xlsx"',
      "Cache-Control": "private, no-store",
    },
  });
}
