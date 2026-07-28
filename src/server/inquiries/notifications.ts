import type { Inquiry } from "@/generated/prisma/client";
import { env } from "@/lib/env";
import { escapeHtml, singleLine } from "@/lib/html";
import type { EmailMessage } from "@/server/email/adapter";

import {
  CONTACT_METHOD_LABELS,
  INQUIRY_REQUEST_TYPE_LABELS,
  INQUIRY_TYPE_LABELS,
  INQUIRY_TYPE_SUBJECT_LABELS,
} from "./constants";

/**
 * Yeni talep bildirimi (şartname 31.1).
 *
 * Ek dosyalar iletiye eklenmez; bunun yerine panelde güvenli indirme sağlayan
 * talep bağlantısı verilir. Kullanıcı girdileri HTML gövdesinde kaçırılır
 * (şartname 27.4).
 */

/** Mesaj özeti; bildirim iletisi tüm metni taşımaz. */
const MESSAGE_SUMMARY_LENGTH = 400;

export function inquiryAdminUrl(inquiryId: string): string {
  return `${env.APP_URL}/admin/requests/${inquiryId}`;
}

type NotificationInput = {
  inquiry: Pick<
    Inquiry,
    | "id"
    | "referenceNumber"
    | "type"
    | "fullName"
    | "companyName"
    | "phone"
    | "email"
    | "preferredContactMethod"
    | "productInterest"
    | "requestType"
    | "quantity"
    | "subject"
    | "message"
    | "locale"
  >;
  companyName: string;
  attachmentCount: number;
  recipients: string[];
};

export function buildInquiryNotification({
  inquiry,
  companyName,
  attachmentCount,
  recipients,
}: NotificationInput): EmailMessage {
  const typeLabel = INQUIRY_TYPE_LABELS[inquiry.type];
  const brand = companyName.trim() === "" ? "Yapı Market" : companyName.trim();
  const subject = singleLine(
    `[${brand}] Yeni ${INQUIRY_TYPE_SUBJECT_LABELS[inquiry.type]} Talebi - ${inquiry.referenceNumber}`,
  );

  const summary =
    inquiry.message.length > MESSAGE_SUMMARY_LENGTH
      ? `${inquiry.message.slice(0, MESSAGE_SUMMARY_LENGTH)}…`
      : inquiry.message;

  const quantity = inquiry.quantity === null ? null : String(inquiry.quantity);

  const rows: { label: string; value: string }[] = [
    { label: "Talep türü", value: typeLabel },
    { label: "Takip numarası", value: inquiry.referenceNumber },
    { label: "Ad soyad", value: inquiry.fullName },
    { label: "Firma", value: inquiry.companyName ?? "—" },
    { label: "Telefon", value: inquiry.phone },
    { label: "E-posta", value: inquiry.email },
    {
      label: "Tercih edilen dönüş yöntemi",
      value: CONTACT_METHOD_LABELS[inquiry.preferredContactMethod],
    },
    { label: "Form dili", value: inquiry.locale === "TR" ? "Türkçe" : "İngilizce" },
  ];

  if (inquiry.subject !== null) {
    rows.push({ label: "Konu", value: inquiry.subject });
  }

  if (inquiry.productInterest !== null) {
    rows.push({ label: "İlgilenilen ürün", value: inquiry.productInterest });
  }

  if (inquiry.requestType !== null) {
    rows.push({
      label: "Talep türü ayrıntısı",
      value: INQUIRY_REQUEST_TYPE_LABELS[inquiry.requestType],
    });
  }

  if (quantity !== null) {
    rows.push({ label: "Miktar", value: quantity });
  }

  if (attachmentCount > 0) {
    rows.push({ label: "Ek dosya", value: `${attachmentCount} adet (panelden indirilebilir)` });
  }

  const link = inquiryAdminUrl(inquiry.id);

  const text = [
    ...rows.map((row) => `${row.label}: ${row.value}`),
    "",
    "Mesaj özeti:",
    summary,
    "",
    `Talebi panelde açın: ${link}`,
  ].join("\n");

  const html = [
    `<h2>${escapeHtml(subject)}</h2>`,
    "<table>",
    ...rows.map(
      (row) =>
        `<tr><th align="left">${escapeHtml(row.label)}</th><td>${escapeHtml(row.value)}</td></tr>`,
    ),
    "</table>",
    "<h3>Mesaj özeti</h3>",
    `<p>${escapeHtml(summary).replace(/\n/g, "<br />")}</p>`,
    `<p><a href="${escapeHtml(link)}">Talebi panelde açın</a></p>`,
  ].join("\n");

  return { to: recipients, subject, text, html };
}
