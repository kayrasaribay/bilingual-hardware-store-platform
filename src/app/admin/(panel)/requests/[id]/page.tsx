import Link from "next/link";
import { notFound } from "next/navigation";

import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import {
  InquiryStatusForm,
  InternalNoteForm,
} from "@/components/admin/inquiries/inquiry-detail-forms";
import { StatusBadge } from "@/components/status-badge";
import { requireAdmin } from "@/server/auth/session";
import {
  CONTACT_METHOD_LABELS,
  INQUIRY_REQUEST_TYPE_LABELS,
  INQUIRY_STATUS_LABELS,
  INQUIRY_TYPE_LABELS,
  NOTIFICATION_STATUS_LABELS,
} from "@/server/inquiries/constants";
import { getInquiryDetail } from "@/server/inquiries/service";

import { archiveInquiryAction, restoreInquiryAction } from "../actions";

export const metadata = { title: "Talep detayı" };

export const dynamic = "force-dynamic";

const DATE_FORMAT = new Intl.DateTimeFormat("tr-TR", { dateStyle: "medium", timeStyle: "short" });

/** Dosya boyutunu okunur biçime çevirir. */
function formatSize(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  }

  if (bytes < 1024 * 1024) {
    return `${Math.round(bytes / 1024)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * Talep detay ekranı (şartname 17.2).
 *
 * İletişim ve firma bilgileri, mesaj, ürün/miktar, ekler, mevcut durum, durum
 * geçmişi ve iç notlar bir arada gösterilir.
 */
export default async function RequestDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();

  const { id } = await params;
  const inquiry = await getInquiryDetail(id);

  if (!inquiry) {
    notFound();
  }

  const isArchived = inquiry.archivedAt !== null;

  const contactRows: { label: string; value: string; href?: string }[] = [
    { label: "Ad soyad", value: inquiry.fullName },
    { label: "Firma", value: inquiry.companyName ?? "—" },
    { label: "Telefon", value: inquiry.phone, href: `tel:${inquiry.phone.replace(/\s/g, "")}` },
    { label: "E-posta", value: inquiry.email, href: `mailto:${inquiry.email}` },
    {
      label: "Tercih edilen dönüş yöntemi",
      value: CONTACT_METHOD_LABELS[inquiry.preferredContactMethod],
    },
  ];

  const requestRows: { label: string; value: string }[] = [
    { label: "Talep türü", value: INQUIRY_TYPE_LABELS[inquiry.type] },
    { label: "Takip numarası", value: inquiry.referenceNumber },
    { label: "Oluşturulma", value: DATE_FORMAT.format(inquiry.createdAt) },
    { label: "Güncellenme", value: DATE_FORMAT.format(inquiry.updatedAt) },
    { label: "Form dili", value: inquiry.locale === "TR" ? "Türkçe" : "İngilizce" },
  ];

  if (inquiry.subject !== null) {
    requestRows.push({ label: "Konu", value: inquiry.subject });
  }

  if (inquiry.productInterest !== null) {
    requestRows.push({ label: "İlgilenilen ürün", value: inquiry.productInterest });
  }

  if (inquiry.requestType !== null) {
    requestRows.push({
      label: "Talep türü ayrıntısı",
      value: INQUIRY_REQUEST_TYPE_LABELS[inquiry.requestType],
    });
  }

  if (inquiry.quantity !== null) {
    requestRows.push({ label: "Miktar", value: String(inquiry.quantity) });
  }

  requestRows.push({
    label: "Gizlilik onayı",
    value: DATE_FORMAT.format(inquiry.consentAcceptedAt),
  });

  if (inquiry.sourceUrl !== null) {
    requestRows.push({ label: "Form adresi", value: inquiry.sourceUrl });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link href="/admin/requests" className="text-sm text-foreground-muted underline">
            ← Talep listesine dön
          </Link>
          <h1 className="mt-1 text-xl font-semibold">
            {inquiry.fullName} · <span className="font-mono">{inquiry.referenceNumber}</span>
          </h1>
          <div className="mt-2 flex flex-wrap gap-2">
            <StatusBadge
              label={INQUIRY_STATUS_LABELS[inquiry.status]}
              tone={inquiry.status === "NEW" ? "warning" : "neutral"}
            />
            {isArchived ? <StatusBadge label="Arşivde" tone="muted" /> : null}
            <StatusBadge
              label={NOTIFICATION_STATUS_LABELS[inquiry.notificationStatus]}
              tone={inquiry.notificationStatus === "SENT" ? "positive" : "muted"}
            />
          </div>
        </div>

        {isArchived ? (
          <ConfirmDialog
            triggerLabel="Arşivden çıkar"
            title="Talebi arşivden çıkar"
            description={`"${inquiry.referenceNumber}" numaralı talep tekrar listede görünecek.`}
            confirmLabel="Arşivden çıkar"
            tone="neutral"
            action={restoreInquiryAction.bind(null, inquiry.id)}
          />
        ) : (
          <ConfirmDialog
            triggerLabel="Arşivle"
            title="Talebi arşivle"
            description={`"${inquiry.referenceNumber}" numaralı talep arşivlenecek ve varsayılan listede görünmeyecek. Talepler silinmez.`}
            confirmLabel="Arşive taşı"
            tone="neutral"
            action={archiveInquiryAction.bind(null, inquiry.id)}
          />
        )}
      </div>

      {/* Bildirim hatası panelde görünür (şartname 16.4, 31.3). */}
      {inquiry.notificationStatus === "FAILED" || inquiry.notificationStatus === "SKIPPED" ? (
        <p
          role="status"
          className="rounded border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900"
        >
          {NOTIFICATION_STATUS_LABELS[inquiry.notificationStatus]}
          {inquiry.notificationError ? `: ${inquiry.notificationError}` : ""} Talep kaydı
          etkilenmedi.
        </p>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-2">
        <DetailCard title="İletişim bilgileri">
          <dl className="space-y-2 text-sm">
            {contactRows.map((row) => (
              <div key={row.label} className="flex flex-wrap justify-between gap-2">
                <dt className="text-foreground-muted">{row.label}</dt>
                <dd className="font-medium wrap-break-word">
                  {row.href ? (
                    <a href={row.href} className="underline">
                      {row.value}
                    </a>
                  ) : (
                    row.value
                  )}
                </dd>
              </div>
            ))}
          </dl>
        </DetailCard>

        <DetailCard title="Talep bilgileri">
          <dl className="space-y-2 text-sm">
            {requestRows.map((row) => (
              <div key={row.label} className="flex flex-wrap justify-between gap-2">
                <dt className="text-foreground-muted">{row.label}</dt>
                <dd className="font-medium wrap-break-word">{row.value}</dd>
              </div>
            ))}
          </dl>
        </DetailCard>
      </div>

      <DetailCard title="Mesaj">
        {/* Kullanıcı girdisi metin olarak render edilir; HTML olarak değil
            (şartname 27.4). */}
        <p className="text-sm whitespace-pre-wrap">{inquiry.message}</p>
      </DetailCard>

      <DetailCard title="Ek dosyalar">
        {inquiry.attachments.length === 0 ? (
          <p className="text-sm text-foreground-muted">Bu talepte ek dosya yok.</p>
        ) : (
          <ul className="space-y-2 text-sm">
            {inquiry.attachments.map((attachment) => (
              <li
                key={attachment.id}
                className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2"
              >
                <span className="wrap-break-word">
                  {attachment.originalFilename}
                  <span className="ml-2 text-xs text-foreground-muted">
                    {formatSize(attachment.sizeBytes)}
                  </span>
                </span>
                {/* Dosyalar tahmin edilebilir adreslerle sunulmaz; indirme
                    yetkilendirilir (şartname 16.3). */}
                <a
                  href={`/api/admin/inquiry-attachments/${attachment.id}`}
                  className="rounded border border-border px-3 py-1.5 text-sm"
                >
                  İndir
                </a>
              </li>
            ))}
          </ul>
        )}
      </DetailCard>

      {isArchived ? (
        <p className="rounded-card border border-border bg-surface p-4 text-sm text-foreground-muted">
          Arşivlenmiş talebin durumu değiştirilemez. Önce arşivden çıkarın.
        </p>
      ) : (
        <InquiryStatusForm inquiryId={inquiry.id} currentStatus={inquiry.status} />
      )}

      <DetailCard title="Durum geçmişi">
        {inquiry.statusHistory.length === 0 ? (
          <p className="text-sm text-foreground-muted">Henüz durum değişikliği yapılmamış.</p>
        ) : (
          <ul className="space-y-3 text-sm">
            {inquiry.statusHistory.map((entry) => (
              <li key={entry.id} className="border-b border-border pb-2">
                <p>
                  <strong>{INQUIRY_STATUS_LABELS[entry.fromStatus]}</strong> →{" "}
                  <strong>{INQUIRY_STATUS_LABELS[entry.toStatus]}</strong>
                </p>
                <p className="text-xs text-foreground-muted">
                  {DATE_FORMAT.format(entry.createdAt)}
                  {entry.changedByAdmin ? ` · ${entry.changedByAdmin.fullName}` : ""}
                </p>
                {entry.note ? <p className="mt-1 whitespace-pre-wrap">{entry.note}</p> : null}
              </li>
            ))}
          </ul>
        )}
      </DetailCard>

      <InternalNoteForm inquiryId={inquiry.id} />

      <DetailCard title="İç notlar">
        {inquiry.internalNotes.length === 0 ? (
          <p className="text-sm text-foreground-muted">Henüz iç not eklenmemiş.</p>
        ) : (
          <ul className="space-y-3 text-sm">
            {inquiry.internalNotes.map((note) => (
              <li key={note.id} className="border-b border-border pb-2">
                <p className="whitespace-pre-wrap">{note.body}</p>
                <p className="mt-1 text-xs text-foreground-muted">
                  {DATE_FORMAT.format(note.createdAt)}
                  {note.createdByAdmin ? ` · ${note.createdByAdmin.fullName}` : ""}
                </p>
              </li>
            ))}
          </ul>
        )}
      </DetailCard>
    </div>
  );
}

function DetailCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-card border border-border bg-surface p-4">
      <h2 className="text-base font-semibold">{title}</h2>
      <div className="mt-3">{children}</div>
    </section>
  );
}
