import Link from "next/link";
import { notFound } from "next/navigation";

import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { StatusBanner } from "@/components/admin/status-banner";
import { StatusBadge } from "@/components/status-badge";
import { requireAdmin } from "@/server/auth/session";
import { DUPLICATE_MODE_LABELS } from "@/server/import/rows";
import { getImportJob, readColumnMapping } from "@/server/import/service";

import { applyImportAction, cancelImportAction } from "../actions";
import {
  IMPORT_STATUS_LABELS,
  importStatusTone,
  ROW_STATUS_LABELS,
  rowStatusTone,
} from "../status";

export const metadata = { title: "İçe Aktarma Önizlemesi" };

export const dynamic = "force-dynamic";

const DATE_FORMAT = new Intl.DateTimeFormat("tr-TR", { dateStyle: "medium", timeStyle: "short" });

/**
 * Önizleme ve sonuç ekranı (şartname 21.6 adım 5–10).
 *
 * Onay verilene kadar hiçbir ürün yazılmamıştır; ekran neyin oluşturulacağını,
 * neyin güncelleneceğini, neyin atlanacağını ve hatalı satırların gerekçesini
 * gösterir.
 */
export default async function ImportJobPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdmin();

  const { id } = await params;
  const result = await getImportJob(id);

  if (!result) {
    notFound();
  }

  const { job, counts } = result;
  const search = await searchParams;
  const mapping = readColumnMapping(job.options);

  const isPending = job.status === "VALIDATED";
  const applicable = (counts.CREATE ?? 0) + (counts.UPDATE ?? 0);

  const errorRows = job.rows.filter((row) => row.status === "ERROR");
  const warningRows = job.rows.filter((row) => row.status !== "ERROR" && row.isWarning);
  const plannedRows = job.rows.filter((row) => row.status !== "ERROR");

  return (
    <div className="space-y-6">
      <div>
        <Link href="/admin/import" className="text-sm text-foreground-muted underline">
          ← İçe aktarma ekranına dön
        </Link>
        <h1 className="mt-1 text-xl font-semibold wrap-break-word">{job.originalFilename}</h1>
        <div className="mt-2 flex flex-wrap gap-2">
          <StatusBadge
            label={IMPORT_STATUS_LABELS[job.status]}
            tone={importStatusTone(job.status)}
          />
          <StatusBadge label={DUPLICATE_MODE_LABELS[job.mode]} tone="neutral" />
        </div>
        <p className="mt-2 text-sm text-foreground-muted">
          {DATE_FORMAT.format(job.startedAt)}
          {job.startedByAdmin ? ` · ${job.startedByAdmin.fullName}` : ""}
        </p>
      </div>

      <StatusBanner
        status={typeof search.sonuc === "string" ? search.sonuc : undefined}
        messages={{ uygulandi: "İçe aktarma tamamlandı." }}
      />

      {/* Adım 6: oluşturulacak ve güncellenecek kayıtların özeti. */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <SummaryCard label="Toplam satır" value={job.totalRows} />
        <SummaryCard
          label={isPending ? "Oluşturulacak" : "Oluşturuldu"}
          value={(isPending ? counts.CREATE : counts.CREATED) ?? 0}
        />
        <SummaryCard
          label={isPending ? "Güncellenecek" : "Güncellendi"}
          value={(isPending ? counts.UPDATE : counts.UPDATED) ?? 0}
        />
        <SummaryCard label="Hatalı" value={counts.ERROR ?? 0} />
      </div>

      {isPending ? (
        <section className="rounded-card border border-amber-300 bg-amber-50 p-4 text-amber-900">
          <h2 className="text-base font-semibold">Onayınız bekleniyor</h2>
          <p className="mt-1 text-sm">
            Bu aşamada hiçbir ürün kaydedilmedi. Onayladığınızda {applicable} satır işlenecek,{" "}
            {counts.SKIP ?? 0} satır atlanacak ve {counts.ERROR ?? 0} hatalı satır dışarıda
            bırakılacak.
          </p>

          <div className="mt-4 flex flex-wrap gap-3">
            <ConfirmDialog
              triggerLabel="Onayla ve içe aktar"
              title="İçe aktarmayı onayla"
              description={`${applicable} satır işlenecek. Hatalı satırlar atlanır ve raporda listelenir. Bu işlem ürünleri oluşturur ve günceller.`}
              confirmLabel="Onayla ve içe aktar"
              tone="neutral"
              blockedReason={
                applicable === 0
                  ? "Uygulanabilir satır yok. Hataları düzeltip dosyayı yeniden yükleyin."
                  : undefined
              }
              action={applyImportAction.bind(null, job.id)}
            />

            <ConfirmDialog
              triggerLabel="Vazgeç"
              title="İçe aktarmayı iptal et"
              description="İş kaydı iptal edilecek. Hiçbir ürün değiştirilmeyecek."
              confirmLabel="İptal et"
              action={cancelImportAction.bind(null, job.id)}
            />
          </div>
        </section>
      ) : null}

      {/* Adım 3: sütun eşleştirmesi. */}
      <section className="rounded-card border border-border bg-surface p-4">
        <h2 className="text-base font-semibold">Sütun Eşleştirme</h2>

        {mapping.matched.length === 0 ? (
          <p className="mt-2 text-sm text-foreground-muted">Eşleştirme bilgisi kaydedilmemiş.</p>
        ) : (
          <ul className="mt-3 flex flex-wrap gap-2">
            {mapping.matched.map((column) => (
              <li
                key={column.key}
                className="rounded-full border border-border px-3 py-1 text-xs text-foreground-muted"
              >
                {column.header} → {column.key}
              </li>
            ))}
          </ul>
        )}

        {mapping.ignored.length > 0 ? (
          <p className="mt-3 text-sm text-foreground-muted">
            Tanınmayan ve yok sayılan sütunlar: {mapping.ignored.join(", ")}
          </p>
        ) : null}
      </section>

      {/* Adım 5: hata raporu. */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold">Hatalı Satırlar ({errorRows.length})</h2>
          <a
            href={`/api/admin/import-jobs/${job.id}/report`}
            className="rounded border border-border px-3 py-2 text-sm"
          >
            Sonuç raporunu indir
          </a>
        </div>

        {errorRows.length === 0 ? (
          <p className="rounded-card border border-dashed border-border p-6 text-center text-sm text-foreground-muted">
            Hatalı satır yok.
          </p>
        ) : (
          <RowTable rows={errorRows} />
        )}
      </section>

      {warningRows.length > 0 ? (
        <section className="space-y-3">
          <h2 className="text-base font-semibold">Uyarılar ({warningRows.length})</h2>
          <RowTable rows={warningRows} />
        </section>
      ) : null}

      <section className="space-y-3">
        <h2 className="text-base font-semibold">
          {isPending ? "İşlenecek Satırlar" : "İşlenen Satırlar"} ({plannedRows.length})
        </h2>

        {plannedRows.length === 0 ? (
          <p className="rounded-card border border-dashed border-border p-6 text-center text-sm text-foreground-muted">
            İşlenecek satır bulunmuyor.
          </p>
        ) : (
          <RowTable rows={plannedRows} />
        )}

        {job.totalRows > job.rows.length ? (
          <p className="text-sm text-foreground-muted">
            İlk {job.rows.length} satır gösteriliyor. Tümü için sonuç raporunu indirin.
          </p>
        ) : null}
      </section>
    </div>
  );
}

function SummaryCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-card border border-border bg-surface p-4">
      <p className="text-sm text-foreground-muted">{label}</p>
      <p className="mt-1 text-2xl font-semibold">{value}</p>
    </div>
  );
}

type RowItem = {
  id: string;
  rowNumber: number;
  status: keyof typeof ROW_STATUS_LABELS;
  isWarning: boolean;
  externalId: string | null;
  sku: string | null;
  message: string | null;
};

function RowTable({ rows }: { rows: RowItem[] }) {
  return (
    <div className="overflow-x-auto rounded-card border border-border bg-surface">
      <table className="w-full min-w-160 text-left">
        <thead className="bg-surface-muted text-sm">
          <tr>
            <th scope="col" className="px-3 py-2 font-medium">
              Satır
            </th>
            <th scope="col" className="px-3 py-2 font-medium">
              Durum
            </th>
            <th scope="col" className="px-3 py-2 font-medium">
              Dış kimlik / Ürün kodu
            </th>
            <th scope="col" className="px-3 py-2 font-medium">
              Açıklama
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} className="border-t border-border align-top">
              <td className="px-3 py-2 text-sm whitespace-nowrap">{row.rowNumber}</td>
              <td className="px-3 py-2">
                <div className="flex flex-wrap gap-1">
                  <StatusBadge
                    label={ROW_STATUS_LABELS[row.status]}
                    tone={rowStatusTone(row.status)}
                  />
                  {row.isWarning ? <StatusBadge label="Uyarı" tone="warning" /> : null}
                </div>
              </td>
              <td className="px-3 py-2 text-sm">
                {row.externalId ?? "—"}
                <span className="block text-xs text-foreground-muted">{row.sku ?? "—"}</span>
              </td>
              <td className="px-3 py-2 text-sm wrap-break-word">{row.message ?? "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
