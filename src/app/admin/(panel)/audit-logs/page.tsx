import Link from "next/link";

import { EmptyState } from "@/components/admin/empty-state";
import { SelectField, TextField } from "@/components/admin/field";
import { PageHeader } from "@/components/admin/page-header";
import { Pagination } from "@/components/pagination";
import { requireAdmin } from "@/server/auth/session";
import {
  isAuditAction,
  listAuditEntityTypes,
  listAuditLogs,
  type AuditFilters,
} from "@/server/audit/queries";
import { AUDIT_ACTIONS, AUDIT_ACTION_LABELS } from "@/server/audit/service";

export const metadata = { title: "İşlem Kayıtları" };

export const dynamic = "force-dynamic";

const DATE_FORMAT = new Intl.DateTimeFormat("tr-TR", { dateStyle: "short", timeStyle: "medium" });

type SearchParams = Record<string, string | string[] | undefined>;

const FILTER_KEYS = ["islem", "tur", "arama"] as const;

function single(params: SearchParams, key: string): string {
  const value = params[key];

  return typeof value === "string" ? value.trim() : "";
}

function readFilters(params: SearchParams): AuditFilters {
  const page = Number.parseInt(single(params, "sayfa"), 10);
  const action = single(params, "islem");

  return {
    action: isAuditAction(action) ? action : null,
    entityType: single(params, "tur"),
    search: single(params, "arama"),
    page: Number.isFinite(page) && page > 0 ? page : 1,
  };
}

function buildHref(params: SearchParams, page: number): string {
  const query = new URLSearchParams();

  for (const key of FILTER_KEYS) {
    const value = single(params, key);

    if (value !== "") {
      query.set(key, value);
    }
  }

  if (page > 1) {
    query.set("sayfa", String(page));
  }

  const search = query.toString();

  return search === "" ? "/admin/audit-logs" : `/admin/audit-logs?${search}`;
}

/**
 * İşlem kayıtları (şartname 27.7, 29.3).
 *
 * Kayıtlar salt okunurdur; panelden değiştirilemez veya silinemez. Hassas
 * veriler kayda yazılmadan önce temizlenir.
 */
export default async function AuditLogsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  await requireAdmin();

  const params = await searchParams;
  const filters = readFilters(params);

  const [result, entityTypes] = await Promise.all([listAuditLogs(filters), listAuditEntityTypes()]);

  const isFiltered = filters.action !== null || filters.entityType !== "" || filters.search !== "";

  return (
    <div className="space-y-6">
      <PageHeader
        title="İşlem Kayıtları"
        description="Yönetim panelinde yapılan kritik işlemlerin kaydı. Kayıtlar değiştirilemez."
      />

      <form
        method="get"
        aria-label="İşlem kaydı filtreleri"
        className="space-y-3 rounded-card border border-border bg-surface p-4"
      >
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <SelectField
            name="islem"
            label="İşlem"
            defaultValue={filters.action ?? ""}
            options={[
              { value: "", label: "Tüm işlemler" },
              ...AUDIT_ACTIONS.map((action) => ({
                value: action,
                label: AUDIT_ACTION_LABELS[action],
              })),
            ]}
          />

          <SelectField
            name="tur"
            label="Kayıt türü"
            defaultValue={filters.entityType}
            options={[
              { value: "", label: "Tüm türler" },
              ...entityTypes.map((type) => ({ value: type, label: type })),
            ]}
          />

          <TextField
            name="arama"
            label="Arama"
            hint="Kayıt adı veya yöneticinin adı."
            defaultValue={filters.search}
          />
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="submit"
            className="rounded bg-accent px-4 py-2 text-sm text-accent-foreground"
          >
            Filtrele
          </button>
          <Link href="/admin/audit-logs" className="rounded border border-border px-3 py-2 text-sm">
            Filtreleri temizle
          </Link>
        </div>
      </form>

      {result.total === 0 ? (
        isFiltered ? (
          <div className="rounded-card border border-dashed border-border p-8 text-center">
            <p className="text-sm text-foreground-muted">
              Bu filtrelerle eşleşen kayıt bulunamadı.
            </p>
            <Link
              href="/admin/audit-logs"
              className="mt-3 inline-block rounded border border-border px-4 py-2 text-sm"
            >
              Filtreleri temizle
            </Link>
          </div>
        ) : (
          <EmptyState
            message="Henüz işlem kaydı yok. Panelde yapılan değişiklikler burada listelenir."
            actionLabel="Ürünlere git"
            actionHref="/admin/products"
          />
        )
      ) : (
        <>
          <div className="overflow-x-auto rounded-card border border-border bg-surface">
            <table className="w-full min-w-200 text-left">
              <thead className="bg-surface-muted text-sm">
                <tr>
                  <th scope="col" className="px-3 py-2 font-medium">
                    Zaman
                  </th>
                  <th scope="col" className="px-3 py-2 font-medium">
                    İşlem
                  </th>
                  <th scope="col" className="px-3 py-2 font-medium">
                    Kayıt
                  </th>
                  <th scope="col" className="px-3 py-2 font-medium">
                    Yönetici
                  </th>
                  <th scope="col" className="px-3 py-2 font-medium">
                    IP
                  </th>
                </tr>
              </thead>
              <tbody>
                {result.items.map((item) => (
                  <tr key={item.id} className="border-t border-border align-top">
                    <td className="px-3 py-2 text-sm whitespace-nowrap">
                      {DATE_FORMAT.format(item.createdAt)}
                    </td>
                    <td className="px-3 py-2 text-sm">
                      {isAuditAction(item.action) ? AUDIT_ACTION_LABELS[item.action] : item.action}
                    </td>
                    <td className="px-3 py-2 text-sm wrap-break-word">
                      {item.entityLabel ?? item.entityType}
                      <span className="block text-xs text-foreground-muted">{item.entityType}</span>
                    </td>
                    <td className="px-3 py-2 text-sm">{item.adminName ?? "—"}</td>
                    <td className="px-3 py-2 text-sm whitespace-nowrap">{item.ipAddress ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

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
