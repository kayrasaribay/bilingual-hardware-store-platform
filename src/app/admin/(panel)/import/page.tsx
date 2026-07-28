import Link from "next/link";

import { PageHeader } from "@/components/admin/page-header";
import { StatusBanner } from "@/components/admin/status-banner";
import { ImportUploadForm } from "@/components/admin/import/import-upload-form";
import { StatusBadge } from "@/components/status-badge";
import { requireAdmin } from "@/server/auth/session";
import { IMPORT_COLUMNS } from "@/server/import/columns";
import { DUPLICATE_MODE_LABELS } from "@/server/import/rows";
import { listImportJobs } from "@/server/import/service";

import { IMPORT_STATUS_LABELS, importStatusTone } from "./status";

export const metadata = { title: "İçe Aktarma" };

export const dynamic = "force-dynamic";

const DATE_FORMAT = new Intl.DateTimeFormat("tr-TR", { dateStyle: "short", timeStyle: "short" });

/**
 * İçe aktarma başlangıç ekranı (şartname 21.3, 21.6).
 *
 * Şablon indirme, dosya yükleme ve geçmiş işler bir arada bulunur.
 */
export default async function ImportPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdmin();

  const params = await searchParams;
  const jobs = await listImportJobs();

  const requiredColumns = IMPORT_COLUMNS.filter((column) => column.requirement === "required");

  return (
    <div className="space-y-6">
      <PageHeader
        title="İçe Aktarma"
        description="Ürünleri Excel veya CSV dosyasıyla toplu olarak ekleyin ve güncelleyin."
      />

      <StatusBanner
        status={typeof params.sonuc === "string" ? params.sonuc : undefined}
        messages={{ iptal: "İçe aktarma iptal edildi. Hiçbir ürün değiştirilmedi." }}
      />

      <section
        aria-labelledby="sablon-baslik"
        className="rounded-card border border-border bg-surface p-4 md:p-5"
      >
        <h2 id="sablon-baslik" className="text-base font-semibold">
          Şablonu İndir
        </h2>
        <p className="mt-1 text-sm text-foreground-muted">
          Şablonda başlık satırı, örnek bir satır, teknik özellik sayfası ve sütun açıklamaları
          bulunur.
        </p>

        {/* Dosya indirmeleri istemci tarafı yönlendirmeyle çalışmaz; bu yüzden
            `next/link` yerine düz bağlantı kullanılır. */}
        <div className="mt-3 flex flex-wrap gap-3">
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a
            href="/api/admin/import-template?format=xlsx"
            className="rounded bg-accent px-4 py-2 text-sm text-accent-foreground"
          >
            Şablonu XLSX indir
          </a>
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a
            href="/api/admin/import-template?format=csv"
            className="rounded border border-border px-4 py-2 text-sm"
          >
            Şablonu CSV indir
          </a>
        </div>

        <p className="mt-3 text-sm text-foreground-muted">
          Zorunlu sütunlar: {requiredColumns.map((column) => column.key).join(", ")}.
        </p>
      </section>

      <ImportUploadForm />

      <section aria-labelledby="gecmis-baslik" className="space-y-3">
        <h2 id="gecmis-baslik" className="text-base font-semibold">
          Geçmiş İşlemler
        </h2>

        {jobs.length === 0 ? (
          <p className="rounded-card border border-dashed border-border p-8 text-center text-sm text-foreground-muted">
            Henüz içe aktarma yapılmamış. Yukarıdan şablonu indirip ilk dosyanızı yükleyebilirsiniz.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-card border border-border bg-surface">
            <table className="w-full min-w-200 text-left">
              <thead className="bg-surface-muted text-sm">
                <tr>
                  <th scope="col" className="px-3 py-2 font-medium">
                    Dosya
                  </th>
                  <th scope="col" className="px-3 py-2 font-medium">
                    Durum
                  </th>
                  <th scope="col" className="px-3 py-2 font-medium">
                    Davranış
                  </th>
                  <th scope="col" className="px-3 py-2 font-medium">
                    Satır
                  </th>
                  <th scope="col" className="px-3 py-2 font-medium">
                    Tarih
                  </th>
                  <th scope="col" className="px-3 py-2 font-medium">
                    İşlemler
                  </th>
                </tr>
              </thead>
              <tbody>
                {jobs.map((job) => (
                  <tr key={job.id} className="border-t border-border align-top">
                    <td className="px-3 py-2">
                      <span className="font-medium wrap-break-word">{job.originalFilename}</span>
                      {job.startedByAdmin ? (
                        <span className="block text-xs text-foreground-muted">
                          {job.startedByAdmin.fullName}
                        </span>
                      ) : null}
                    </td>
                    <td className="px-3 py-2">
                      <StatusBadge
                        label={IMPORT_STATUS_LABELS[job.status]}
                        tone={importStatusTone(job.status)}
                      />
                    </td>
                    <td className="px-3 py-2 text-sm">{DUPLICATE_MODE_LABELS[job.mode]}</td>
                    <td className="px-3 py-2 text-sm whitespace-nowrap">
                      {job.totalRows} satır
                      <span className="block text-xs text-foreground-muted">
                        {job.failedRows} hatalı · {job.warningRows} uyarı
                      </span>
                    </td>
                    <td className="px-3 py-2 text-sm whitespace-nowrap">
                      {DATE_FORMAT.format(job.startedAt)}
                    </td>
                    <td className="px-3 py-2">
                      <Link
                        href={`/admin/import/${job.id}`}
                        className="rounded border border-border px-3 py-1.5 text-sm"
                      >
                        Aç
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
