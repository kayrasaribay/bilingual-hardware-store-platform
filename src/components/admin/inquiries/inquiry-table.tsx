"use client";

import Link from "next/link";
import { useActionState, useState } from "react";

import { initialFormState } from "@/components/admin/form-section";
import { StatusBadge } from "@/components/status-badge";
import {
  INQUIRY_STATUSES,
  INQUIRY_STATUS_LABELS,
  INQUIRY_TYPE_LABELS,
} from "@/server/inquiries/constants";
import type { InquiryListItem } from "@/server/inquiries/service";
import type { InquiryStatus } from "@/generated/prisma/client";

import { bulkInquiryStatusAction } from "@/app/admin/(panel)/requests/actions";

/**
 * Talep listesi tablosu (şartname 17.4, 17.5, 18.3).
 *
 * Toplu durum değişikliği satır seçimi gerektirdiği için tablo istemci
 * bileşenidir; veriler sunucuda filtrelenip sayfalanmış olarak gelir.
 * Telefon, e-posta ve mesaj listede gösterilmez; bu bilgiler yalnızca detay
 * ekranındadır (şartname 18.1).
 */
type InquiryTableProps = {
  items: InquiryListItem[];
};

const BULK_FORM_ID = "talep-toplu-islem";

const DATE_FORMAT = new Intl.DateTimeFormat("tr-TR", { dateStyle: "short", timeStyle: "short" });

function statusTone(status: InquiryStatus) {
  if (status === "NEW") return "warning" as const;
  if (status === "COMPLETED") return "positive" as const;
  if (status === "IRRELEVANT") return "muted" as const;

  return "neutral" as const;
}

export function InquiryTable({ items }: InquiryTableProps) {
  const [selected, setSelected] = useState<string[]>([]);
  const [state, formAction, isPending] = useActionState(bulkInquiryStatusAction, initialFormState);

  const allSelected = items.length > 0 && selected.length === items.length;

  function toggle(id: string) {
    setSelected((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    );
  }

  return (
    <div className="space-y-3">
      <form
        id={BULK_FORM_ID}
        action={formAction}
        className="flex flex-wrap items-center gap-3 rounded-card border border-border bg-surface p-3"
      >
        <label className="flex items-center gap-2 text-sm">
          <span>Seçili {selected.length} talep için durum:</span>
          <select
            name="bulkStatus"
            defaultValue=""
            className="rounded border border-border bg-surface px-3 py-2 text-sm"
          >
            <option value="">— Durum seçin —</option>
            {INQUIRY_STATUSES.map((status) => (
              <option key={status} value={status}>
                {INQUIRY_STATUS_LABELS[status]}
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

      <div className="overflow-x-auto rounded-card border border-border bg-surface">
        <table className="w-full min-w-200 text-left">
          <thead className="bg-surface-muted text-sm">
            <tr>
              <th scope="col" className="px-3 py-2">
                <input
                  type="checkbox"
                  form={BULK_FORM_ID}
                  checked={allSelected}
                  onChange={() => setSelected(allSelected ? [] : items.map((item) => item.id))}
                  aria-label="Tüm talepleri seç"
                  className="size-4 accent-accent"
                />
              </th>
              <th scope="col" className="px-3 py-2 font-medium">
                Takip no
              </th>
              <th scope="col" className="px-3 py-2 font-medium">
                Tür
              </th>
              <th scope="col" className="px-3 py-2 font-medium">
                Gönderen
              </th>
              <th scope="col" className="px-3 py-2 font-medium">
                Durum
              </th>
              <th scope="col" className="px-3 py-2 font-medium">
                Geliş tarihi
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
                    aria-label={`${item.referenceNumber} numaralı talebi seç`}
                    className="size-4 accent-accent"
                  />
                </td>
                <td className="px-3 py-2 font-mono text-sm whitespace-nowrap">
                  {item.referenceNumber}
                </td>
                <td className="px-3 py-2 text-sm">{INQUIRY_TYPE_LABELS[item.type]}</td>
                <td className="px-3 py-2">
                  <span className="font-medium">{item.fullName}</span>
                  {item.companyName ? (
                    <span className="block text-xs text-foreground-muted">{item.companyName}</span>
                  ) : null}
                </td>
                <td className="px-3 py-2">
                  <div className="flex flex-wrap gap-1">
                    <StatusBadge
                      label={INQUIRY_STATUS_LABELS[item.status]}
                      tone={statusTone(item.status)}
                    />
                    {item.archivedAt !== null ? <StatusBadge label="Arşivde" tone="muted" /> : null}
                    {item.attachmentCount > 0 ? (
                      <StatusBadge label={`${item.attachmentCount} ek`} tone="neutral" />
                    ) : null}
                    {item.notificationFailed ? (
                      <StatusBadge label="Bildirim gönderilemedi" tone="warning" />
                    ) : null}
                  </div>
                </td>
                <td className="px-3 py-2 text-sm whitespace-nowrap">
                  {DATE_FORMAT.format(item.createdAt)}
                </td>
                <td className="px-3 py-2">
                  <Link
                    href={`/admin/requests/${item.id}`}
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
    </div>
  );
}
