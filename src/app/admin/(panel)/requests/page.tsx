import Link from "next/link";

import { EmptyState } from "@/components/admin/empty-state";
import { PageHeader } from "@/components/admin/page-header";
import { StatusBanner } from "@/components/admin/status-banner";
import { InquiryFiltersBar } from "@/components/admin/inquiries/inquiry-filters";
import { InquiryTable } from "@/components/admin/inquiries/inquiry-table";
import { Pagination } from "@/components/pagination";
import { requireAdmin } from "@/server/auth/session";
import {
  buildInquiryQuery,
  readInquiryFilters,
  singleParam,
  type SearchParams,
} from "@/server/inquiries/filters";
import { listInquiries } from "@/server/inquiries/service";

export const metadata = { title: "Talepler" };

export const dynamic = "force-dynamic";

/** Sayfalama bağlantıları mevcut filtreleri korur. */
function buildHref(params: SearchParams, page: number): string {
  const query = buildInquiryQuery(params);

  if (page > 1) {
    query.set("sayfa", String(page));
  }

  const search = query.toString();

  return search === "" ? "/admin/requests" : `/admin/requests?${search}`;
}

export default async function RequestsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  await requireAdmin();

  const params = await searchParams;
  const filters = readInquiryFilters(params);
  const result = await listInquiries(filters);

  const isFiltered =
    filters.type !== null ||
    filters.status !== null ||
    filters.search !== "" ||
    filters.phone !== "" ||
    filters.email !== "" ||
    filters.dateFrom !== "" ||
    filters.dateTo !== "";

  const exportQuery = buildInquiryQuery(params).toString();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Talepler"
        description="Formlardan gelen talepler burada toplanır. Talepler silinmez, arşivlenir."
      />

      <StatusBanner
        status={singleParam(params, "sonuc")}
        messages={{ arsivlendi: "Talep arşivlendi." }}
      />

      <InquiryFiltersBar filters={filters} />

      {result.total === 0 ? (
        isFiltered ? (
          <div className="rounded-card border border-dashed border-border p-8 text-center">
            <p className="text-sm text-foreground-muted">
              Bu filtrelerle eşleşen talep bulunamadı.
            </p>
            <Link
              href="/admin/requests"
              className="mt-3 inline-block rounded border border-border px-4 py-2 text-sm"
            >
              Filtreleri temizle
            </Link>
          </div>
        ) : (
          // Boş durumda uygun sonraki eylem, bildirim ve form ayarlarını
          // gözden geçirmektir (şartname 41.1).
          <EmptyState
            message="Henüz talep gelmemiş. Formlardan gelen talepler burada listelenir."
            actionLabel="Form ve bildirim ayarları"
            actionHref="/admin/settings"
          />
        )
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-foreground-muted">Toplam {result.total} talep.</p>
            <a
              href={
                exportQuery === ""
                  ? "/api/admin/inquiries/export"
                  : `/api/admin/inquiries/export?${exportQuery}`
              }
              className="rounded border border-border px-3 py-2 text-sm"
            >
              CSV olarak indir
            </a>
          </div>

          <InquiryTable items={result.items} />

          <Pagination
            page={result.page}
            pageCount={result.pageCount}
            label="Sayfalama"
            summary={`Toplam ${result.total} kayıt · Sayfa ${result.page} / ${result.pageCount}`}
            previousLabel="Önceki"
            nextLabel="Sonraki"
            hrefFor={(page) => buildHref(params, page)}
          />
        </>
      )}
    </div>
  );
}
