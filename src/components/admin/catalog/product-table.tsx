"use client";

import Link from "next/link";
import { useActionState, useState } from "react";

import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { initialFormState } from "@/components/admin/form-section";
import { StatusBadge } from "@/components/status-badge";
import {
  PUBLICATION_STATUS_LABELS,
  SALES_UNIT_LABELS,
  STOCK_STATUS_LABELS,
} from "@/server/products/schemas";
import { BULK_ACTIONS, BULK_ACTION_LABELS } from "@/server/products/constants";
import type { ProductListItem } from "@/server/products/service";

import {
  archiveProductAction,
  bulkProductAction,
  deleteProductAction,
  duplicateProductAction,
} from "@/app/admin/(panel)/products/actions";

/**
 * Ürün listesi tablosu (şartname 18.3, 18.4, 41.4).
 *
 * Toplu işlem için satır seçimi gerektiğinden tablo istemci bileşenidir;
 * veriler sunucuda filtrelenip sayfalanmış olarak gelir.
 */
type ProductTableProps = {
  items: ProductListItem[];
};

const BULK_FORM_ID = "toplu-islem";

const DATE_FORMAT = new Intl.DateTimeFormat("tr-TR", { dateStyle: "short", timeStyle: "short" });

function publicationTone(status: ProductListItem["publicationStatus"]) {
  if (status === "PUBLISHED") return "positive" as const;
  if (status === "ARCHIVED") return "muted" as const;
  return "warning" as const;
}

export function ProductTable({ items }: ProductTableProps) {
  const [selected, setSelected] = useState<string[]>([]);
  const [state, formAction, isPending] = useActionState(bulkProductAction, initialFormState);

  const allSelected = items.length > 0 && selected.length === items.length;

  function toggle(id: string) {
    setSelected((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    );
  }

  return (
    // Satırlardaki onay diyalogları kendi formlarını açtığı için toplu işlem
    // formu tabloyu sarmalamaz; seçim kutuları `form` niteliğiyle bağlanır.
    <div className="space-y-3">
      <form
        id={BULK_FORM_ID}
        action={formAction}
        className="flex flex-wrap items-center gap-3 rounded-card border border-border bg-surface p-3"
      >
        <label className="flex items-center gap-2 text-sm">
          <span>Seçili {selected.length} ürün için:</span>
          <select
            name="bulkAction"
            defaultValue=""
            className="rounded border border-border bg-surface px-3 py-2 text-sm"
          >
            <option value="">— İşlem seçin —</option>
            {BULK_ACTIONS.map((action) => (
              <option key={action} value={action}>
                {BULK_ACTION_LABELS[action]}
              </option>
            ))}
          </select>
        </label>

        <button
          type="submit"
          disabled={selected.length === 0 || isPending}
          className="rounded bg-accent px-4 py-2 text-sm text-accent-foreground disabled:opacity-60"
        >
          {isPending ? "Uygulanıyor…" : "Uygula"}
        </button>

        {state.status === "error" && state.message ? (
          <p role="alert" className="text-sm text-red-700">
            {state.message}
          </p>
        ) : null}

        {state.status === "success" && state.message ? (
          <p role="status" className="text-sm text-emerald-700">
            {state.message}
          </p>
        ) : null}
      </form>

      {/* Seçili ürünlerin dışa aktarımı (şartname 22, 41.4). İndirme kaydı
          değiştirmediği için toplu işlem formunun dışında tutulur. */}
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <span className="text-foreground-muted">Seçili {selected.length} ürünü dışa aktar:</span>

        {selected.length === 0 ? (
          <span className="text-foreground-muted">Önce ürün seçin.</span>
        ) : (
          <>
            <a
              href={`/api/admin/products/export?bicim=xlsx&secili=${selected.join(",")}`}
              className="rounded border border-border px-3 py-1.5"
            >
              XLSX indir
            </a>
            <a
              href={`/api/admin/products/export?bicim=csv&secili=${selected.join(",")}`}
              className="rounded border border-border px-3 py-1.5"
            >
              CSV indir
            </a>
          </>
        )}
      </div>

      <div className="overflow-x-auto rounded-card border border-border bg-surface">
        <table className="w-full min-w-240 text-left">
          <thead className="bg-surface-muted text-sm">
            <tr>
              <th scope="col" className="px-3 py-2">
                <input
                  type="checkbox"
                  form={BULK_FORM_ID}
                  checked={allSelected}
                  onChange={() => setSelected(allSelected ? [] : items.map((item) => item.id))}
                  aria-label="Tüm ürünleri seç"
                  className="size-4 accent-accent"
                />
              </th>
              <th scope="col" className="px-3 py-2 font-medium">
                Görsel
              </th>
              <th scope="col" className="px-3 py-2 font-medium">
                Ürün
              </th>
              <th scope="col" className="px-3 py-2 font-medium">
                Kategori
              </th>
              <th scope="col" className="px-3 py-2 font-medium">
                Marka
              </th>
              <th scope="col" className="px-3 py-2 font-medium">
                Stok
              </th>
              <th scope="col" className="px-3 py-2 font-medium">
                Durum
              </th>
              <th scope="col" className="px-3 py-2 font-medium">
                Güncelleme
              </th>
              <th scope="col" className="px-3 py-2 font-medium">
                İşlemler
              </th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id} className="border-t border-border align-top">
                <td className="px-3 py-2">
                  <input
                    type="checkbox"
                    form={BULK_FORM_ID}
                    name="selectedIds"
                    value={item.id}
                    checked={selected.includes(item.id)}
                    onChange={() => toggle(item.id)}
                    aria-label={`${item.nameTr} ürününü seç`}
                    className="size-4 accent-accent"
                  />
                </td>
                <td className="px-3 py-2">
                  {item.mainImageMediaId ? (
                    // Görseller kimliğe göre sunulur; depolama anahtarı dışarı verilmez.
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={`/api/media/${item.mainImageMediaId}`}
                      alt=""
                      className="h-10 w-10 rounded border border-border object-contain"
                    />
                  ) : (
                    <span className="text-xs text-foreground-muted">Görsel yok</span>
                  )}
                </td>
                <td className="px-3 py-2">
                  <span className="font-medium">{item.nameTr}</span>
                  <span className="block text-xs text-foreground-muted">
                    {item.sku ? `${item.sku} · ` : ""}
                    {SALES_UNIT_LABELS[item.salesUnit]}
                    {item.isFeatured ? " · Öne çıkan" : ""}
                  </span>
                </td>
                <td className="px-3 py-2 text-sm">{item.categoryName}</td>
                <td className="px-3 py-2 text-sm">{item.brandName ?? "—"}</td>
                <td className="px-3 py-2 text-sm">{STOCK_STATUS_LABELS[item.stockStatus]}</td>
                <td className="px-3 py-2">
                  <div className="flex flex-wrap gap-1">
                    <StatusBadge
                      label={PUBLICATION_STATUS_LABELS[item.publicationStatus]}
                      tone={publicationTone(item.publicationStatus)}
                    />
                    <StatusBadge
                      label={item.isActive ? "Aktif" : "Pasif"}
                      tone={item.isActive ? "neutral" : "muted"}
                    />
                  </div>
                </td>
                <td className="px-3 py-2 text-sm whitespace-nowrap">
                  {DATE_FORMAT.format(item.updatedAt)}
                </td>
                <td className="px-3 py-2">
                  <div className="flex flex-wrap gap-2">
                    <Link
                      href={`/admin/products/${item.id}`}
                      className="rounded border border-border px-3 py-1.5 text-sm"
                    >
                      Düzenle
                    </Link>

                    <ConfirmDialog
                      triggerLabel="Çoğalt"
                      title="Ürünü çoğalt"
                      description={`"${item.nameTr}" ürününün taslak bir kopyası oluşturulacak. Ürün kodu kopyalanmaz.`}
                      confirmLabel="Kopyayı oluştur"
                      tone="neutral"
                      action={duplicateProductAction.bind(null, item.id)}
                    />

                    {item.publicationStatus === "ARCHIVED" ? (
                      <ConfirmDialog
                        triggerLabel="Sil"
                        title="Ürünü kalıcı olarak sil"
                        description={`"${item.nameTr}" ürünü ve görsel bağlantıları kalıcı olarak silinecek. Bu işlem geri alınamaz. Yüklenen görsel dosyaları medya kitaplığında kalır.`}
                        confirmLabel="Kalıcı olarak sil"
                        action={deleteProductAction.bind(null, item.id)}
                      />
                    ) : (
                      <ConfirmDialog
                        triggerLabel="Arşivle"
                        title="Ürünü arşivle"
                        description={`"${item.nameTr}" ürünü arşivlenecek ve sitede görünmeyecek. Arşivden sonra kalıcı olarak da silebilirsiniz.`}
                        confirmLabel="Arşive taşı"
                        tone="neutral"
                        action={archiveProductAction.bind(null, item.id)}
                      />
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
