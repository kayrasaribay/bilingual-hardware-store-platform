"use server";

import { headers } from "next/headers";

import type { InquiryFormState } from "@/components/public/inquiry-form";
import { checkbox, text } from "@/lib/form-data";
import { env } from "@/lib/env";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { LocaleCode } from "@/lib/i18n/locales";
import { bulkPurchasePath, contactPath } from "@/lib/routes";
import { submitInquiry, type InquiryKind, type SubmitResult } from "@/server/inquiries/service";
import type { AttachmentRejection } from "@/server/inquiries/attachments";
import type { SpamRejection } from "@/server/inquiries/spam";

/**
 * Halka açık form eylemleri (şartname 16, 29.2).
 *
 * İş mantığı servistedir; burada yalnızca form verisi okunur, istemcinin
 * adresi alınır ve sonuç ziyaretçinin dilinde bir form durumuna çevrilir.
 * Yalnızca beklenen alanlar okunur; formda gönderilen başka alanlar yok
 * sayılır (şartname 27.1).
 */

/** İstemci adresi; ters vekil sunucu arkasında başlıklardan okunur. */
async function clientIpAddress(): Promise<string | null> {
  const headerList = await headers();
  const forwarded = headerList.get("x-forwarded-for");

  if (forwarded !== null && forwarded.trim() !== "") {
    return forwarded.split(",")[0]?.trim() ?? null;
  }

  const real = headerList.get("x-real-ip");

  return real !== null && real.trim() !== "" ? real.trim() : null;
}

function spamMessage(locale: LocaleCode, reason: SpamRejection): string {
  const texts = getDictionary(locale).forms;

  if (reason === "honeypot") return texts.spamHoneypot;
  if (reason === "too-fast") return texts.spamTooFast;
  if (reason === "duplicate") return texts.spamDuplicate;

  return texts.spamRateLimit;
}

function attachmentMessage(locale: LocaleCode, rejection: AttachmentRejection): string {
  const texts = getDictionary(locale).forms;

  if (rejection.reason === "count") return `${texts.fileTooMany} ${rejection.limit}`;
  if (rejection.reason === "size") return `${texts.fileTooLarge} ${rejection.filename}`;
  if (rejection.reason === "type") return `${texts.fileTypeInvalid} ${rejection.filename}`;
  if (rejection.reason === "empty") return `${texts.fileEmpty} ${rejection.filename}`;

  return texts.fileDisabled;
}

function toFormState(locale: LocaleCode, result: SubmitResult): InquiryFormState {
  const texts = getDictionary(locale).forms;

  if (result.status === "success") {
    return { status: "success", referenceNumber: result.referenceNumber };
  }

  if (result.status === "invalid") {
    return {
      status: "error",
      message: texts.errorSummaryTitle,
      fieldErrors: result.fieldErrors,
    };
  }

  if (result.status === "attachment-rejected") {
    return { status: "error", message: attachmentMessage(locale, result.rejection) };
  }

  return { status: "error", message: spamMessage(locale, result.reason) };
}

/** Formdaki dosya alanını okur; dosya seçilmemişse boş liste döner. */
function files(formData: FormData, name: string): File[] {
  return formData.getAll(name).filter((value): value is File => value instanceof File);
}

async function handleSubmission(
  kind: InquiryKind,
  locale: LocaleCode,
  formData: FormData,
): Promise<InquiryFormState> {
  const sourceUrl = `${env.APP_URL}${kind === "bulk" ? bulkPurchasePath(locale) : contactPath(locale)}`;

  const shared = {
    fullName: text(formData, "fullName"),
    phone: text(formData, "phone"),
    email: text(formData, "email"),
    companyName: text(formData, "companyName"),
    preferredContactMethod: text(formData, "preferredContactMethod"),
    message: text(formData, "message"),
    consent: checkbox(formData, "consent"),
  };

  const values =
    kind === "bulk"
      ? {
          ...shared,
          productInterest: text(formData, "productInterest"),
          requestType: text(formData, "requestType"),
          quantity: text(formData, "quantity"),
        }
      : { ...shared, subject: text(formData, "subject") };

  try {
    const result = await submitInquiry({
      kind,
      locale,
      values,
      files: kind === "bulk" ? files(formData, "attachments") : [],
      honeypot: text(formData, "website"),
      startedAt: text(formData, "startedAt"),
      ipAddress: await clientIpAddress(),
      sourceUrl,
    });

    return toFormState(locale, result);
  } catch (error) {
    // Beklenmeyen hatada ayrıntı kullanıcıya gösterilmez (şartname 29.4).
    console.error("Talep kaydedilemedi", error);

    return { status: "error", message: getDictionary(locale).forms.genericError };
  }
}

export async function submitBulkInquiryAction(
  locale: LocaleCode,
  _state: InquiryFormState,
  formData: FormData,
): Promise<InquiryFormState> {
  return handleSubmission("bulk", locale, formData);
}

export async function submitContactInquiryAction(
  locale: LocaleCode,
  _state: InquiryFormState,
  formData: FormData,
): Promise<InquiryFormState> {
  return handleSubmission("contact", locale, formData);
}
