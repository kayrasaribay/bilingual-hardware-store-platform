import { NextResponse } from "next/server";

import { requireAdminForApi } from "@/server/auth/api-guard";

import { readInquiryFilters, type SearchParams } from "@/server/inquiries/filters";
import { exportInquiriesCsv } from "@/server/inquiries/service";

/**
 * Talep listesinin CSV olarak dışa aktarılması (şartname 17.5).
 *
 * Aynı filtreler liste ekranıyla paylaşılır. Yetkilendirme servis katmanında
 * doğrulanır (şartname 27.3); dosya hassas iletişim bilgisi içerdiği için
 * önbelleğe alınmaz.
 */
export async function GET(request: Request) {
  const guard = await requireAdminForApi();

  if ("response" in guard) {
    return guard.response;
  }

  const url = new URL(request.url);

  const params: SearchParams = {};

  for (const [key, value] of url.searchParams.entries()) {
    params[key] = value;
  }

  const csv = await exportInquiriesCsv(readInquiryFilters(params));
  const date = new Date().toISOString().slice(0, 10);

  // Excel'in Türkçe karakterleri doğru okuması için BOM eklenir.
  return new NextResponse(`﻿${csv}`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="talepler-${date}.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}
