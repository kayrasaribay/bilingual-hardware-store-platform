import { randomBytes } from "node:crypto";

import type { Inquiry, InquiryStatus, InquiryType, Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db/client";
import { toFieldErrors } from "@/lib/validation/field-errors";
import { toPrismaLocale, type LocaleCode } from "@/lib/i18n/locales";
import { recordAudit } from "@/server/audit/service";
import { requireAdmin } from "@/server/auth/session";
import { sendEmail, type EmailResult } from "@/server/email/service";
import { getStorageAdapter } from "@/server/media/storage";
import { RuleError } from "@/server/rule-error";
import { parseFormSettings, type FormSettings } from "@/server/settings/form-schemas";
import { getSiteSettings } from "@/server/settings/service";

import {
  removeStoredAttachments,
  storeAttachments,
  validateAttachments,
  type AttachmentRejection,
} from "./attachments";
import { INQUIRIES_PER_PAGE, isValidStatusTransition, type InquirySort } from "./constants";
import { buildInquiryNotification } from "./notifications";
import {
  bulkInquirySchema,
  contactInquirySchema,
  internalNoteSchema,
  statusChangeSchema,
} from "./schemas";
import {
  buildContentHash,
  checkSubmissionHistory,
  checkSubmissionTiming,
  recordSubmissionAttempt,
  type SpamRejection,
} from "./spam";

/**
 * Talep servisi (şartname 16, 17, 29.2, 29.3).
 *
 * Halka açık gönderim akışı ve panel işlemleri burada toplanır; arayüz
 * bileşenleri iş mantığı içermez (şartname 29). Panel işlemlerinin tamamı
 * yetkilendirmeyi ayrıca doğrular (şartname 27.3).
 *
 * Talep kaydı e-posta gönderimine bağlı değildir: bildirim başarısız olsa da
 * kayıt korunur ve hata talebin üzerine yazılır (şartname 16.4, 31.3).
 */

// ---------------------------------------------------------------------------
// Halka açık gönderim
// ---------------------------------------------------------------------------

export type InquiryKind = "bulk" | "contact";

export type InquirySubmission = {
  kind: InquiryKind;
  locale: LocaleCode;
  /** Formdan gelen ham alanlar; doğrulama burada yapılır. */
  values: Record<string, unknown>;
  files: File[];
  honeypot: string;
  startedAt: string;
  ipAddress: string | null;
  sourceUrl: string | null;
};

export type SubmitResult =
  | {
      status: "success";
      referenceNumber: string;
      notification: EmailResult["status"];
    }
  | { status: "invalid"; fieldErrors: Record<string, string[]> }
  | { status: "rejected"; reason: SpamRejection }
  | { status: "attachment-rejected"; rejection: AttachmentRejection };

/** Takip numarası (şartname 16.4). Tahmin edilemez olması için rastgele üretilir. */
function generateReferenceNumber(): string {
  const random = randomBytes(5).toString("hex").toUpperCase();

  return `TLP-${random}`;
}

/**
 * Formdan gelen talebi doğrular, spam kontrollerinden geçirir, kaydeder ve
 * bildirim gönderimini dener. Başarı yalnızca kayıt yazıldıktan sonra döner.
 */
export async function submitInquiry(submission: InquirySubmission): Promise<SubmitResult> {
  const siteSettings = await getSiteSettings();
  const formSettings = parseFormSettings(siteSettings.formSettings);

  const schema =
    submission.kind === "bulk"
      ? bulkInquirySchema(submission.locale)
      : contactInquirySchema(submission.locale);

  const parsed = schema.safeParse(submission.values);

  if (!parsed.success) {
    return { status: "invalid", fieldErrors: toFieldErrors(parsed.error.issues) };
  }

  // Ek dosya yalnızca toplu alım formunda desteklenir (şartname 16.3).
  const incomingFiles = submission.kind === "bulk" ? submission.files : [];
  const attachmentCheck = validateAttachments(incomingFiles, formSettings);

  if (!attachmentCheck.accepted) {
    return { status: "attachment-rejected", rejection: attachmentCheck.rejection };
  }

  const timing = checkSubmissionTiming(submission.honeypot, submission.startedAt, formSettings);

  if (!timing.accepted) {
    return { status: "rejected", reason: timing.reason };
  }

  const contentHash = buildContentHash([
    submission.kind,
    parsed.data.email,
    parsed.data.phone,
    parsed.data.message,
  ]);

  const history = await checkSubmissionHistory(submission.ipAddress, contentHash, formSettings);

  if (!history.accepted) {
    return { status: "rejected", reason: history.reason };
  }

  const stored = await storeAttachments(attachmentCheck.files);

  let inquiry: Inquiry;

  try {
    await recordSubmissionAttempt(submission.ipAddress, contentHash);

    inquiry = await prisma.inquiry.create({
      data: {
        referenceNumber: generateReferenceNumber(),
        type: submission.kind === "bulk" ? "BULK_PURCHASE" : "GENERAL_CONTACT",
        fullName: parsed.data.fullName,
        phone: parsed.data.phone,
        email: parsed.data.email,
        companyName: parsed.data.companyName,
        subject: "subject" in parsed.data ? parsed.data.subject : null,
        productInterest: "productInterest" in parsed.data ? parsed.data.productInterest : null,
        requestType: "requestType" in parsed.data ? parsed.data.requestType : null,
        quantity: "quantity" in parsed.data ? parsed.data.quantity : null,
        preferredContactMethod: parsed.data.preferredContactMethod,
        message: parsed.data.message,
        locale: toPrismaLocale(submission.locale),
        consentAcceptedAt: new Date(),
        sourceUrl: submission.sourceUrl,
        attachments: stored.length === 0 ? undefined : { create: stored },
      },
    });
  } catch (error) {
    // Kayıt yazılamadıysa yüklenen dosyalar arkada bırakılmaz.
    await removeStoredAttachments(stored.map((item) => item.privateStorageKey));
    throw error;
  }

  const notification = await notifyNewInquiry(
    inquiry,
    stored.length,
    siteSettings.notificationEmails,
    siteSettings.companyName,
  );

  return {
    status: "success",
    referenceNumber: inquiry.referenceNumber,
    notification: notification.status,
  };
}

/**
 * Bildirimi dener ve sonucu talebin üzerine yazar. Hata fırlatmaz; kayıt
 * hiçbir durumda kaybolmaz (şartname 16.4).
 */
async function notifyNewInquiry(
  inquiry: Inquiry,
  attachmentCount: number,
  recipients: string[],
  companyName: string,
): Promise<EmailResult> {
  const message = buildInquiryNotification({
    inquiry,
    companyName,
    attachmentCount,
    recipients,
  });

  const result = await sendEmail(message);

  await prisma.inquiry
    .update({
      where: { id: inquiry.id },
      data: {
        notificationStatus: result.status,
        notificationAttemptedAt: new Date(),
        notificationError:
          result.status === "FAILED"
            ? result.error
            : result.status === "SKIPPED"
              ? result.reason
              : null,
      },
    })
    .catch(() => undefined);

  return result;
}

/** Halka açık formların ihtiyaç duyduğu ayarlar. */
export async function getPublicFormSettings(): Promise<FormSettings> {
  const settings = await getSiteSettings();

  return parseFormSettings(settings.formSettings);
}

// ---------------------------------------------------------------------------
// Panel: listeleme
// ---------------------------------------------------------------------------

export type InquiryFilters = {
  type: InquiryType | null;
  status: InquiryStatus | null;
  /** Ad veya firma araması (şartname 17.4). */
  search: string;
  phone: string;
  email: string;
  dateFrom: string;
  dateTo: string;
  includeArchived: boolean;
  sort: InquirySort;
  page: number;
};

export type InquiryListItem = {
  id: string;
  referenceNumber: string;
  type: InquiryType;
  status: InquiryStatus;
  fullName: string;
  companyName: string | null;
  createdAt: Date;
  updatedAt: Date;
  archivedAt: Date | null;
  attachmentCount: number;
  notificationFailed: boolean;
};

export type InquiryListResult = {
  items: InquiryListItem[];
  total: number;
  page: number;
  pageCount: number;
};

/** Tarih filtresi; geçersiz değer yok sayılır. */
function parseDate(value: string, endOfDay: boolean): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return null;
  }

  const date = new Date(`${value}T${endOfDay ? "23:59:59.999" : "00:00:00.000"}`);

  return Number.isNaN(date.getTime()) ? null : date;
}

function buildWhere(filters: InquiryFilters): Prisma.InquiryWhereInput {
  const where: Prisma.InquiryWhereInput = {};

  if (!filters.includeArchived) {
    where.archivedAt = null;
  }

  if (filters.type !== null) {
    where.type = filters.type;
  }

  if (filters.status !== null) {
    where.status = filters.status;
  }

  if (filters.search !== "") {
    where.OR = [
      { fullName: { contains: filters.search, mode: "insensitive" } },
      { companyName: { contains: filters.search, mode: "insensitive" } },
      { referenceNumber: { contains: filters.search, mode: "insensitive" } },
    ];
  }

  if (filters.phone !== "") {
    where.phone = { contains: filters.phone.trim(), mode: "insensitive" };
  }

  if (filters.email !== "") {
    where.email = { contains: filters.email.trim(), mode: "insensitive" };
  }

  const from = parseDate(filters.dateFrom, false);
  const to = parseDate(filters.dateTo, true);

  if (from !== null || to !== null) {
    where.createdAt = {
      ...(from === null ? {} : { gte: from }),
      ...(to === null ? {} : { lte: to }),
    };
  }

  return where;
}

function buildOrderBy(sort: InquirySort): Prisma.InquiryOrderByWithRelationInput[] {
  if (sort === "eski") {
    return [{ createdAt: "asc" }];
  }

  if (sort === "guncel") {
    return [{ updatedAt: "desc" }];
  }

  if (sort === "durum") {
    return [{ status: "asc" }, { createdAt: "desc" }];
  }

  return [{ createdAt: "desc" }];
}

/**
 * Talep listesi (şartname 17.4, 18.3).
 *
 * Filtreleme, sıralama ve sayfalama veritabanında yapılır. Listede hassas
 * iletişim bilgileri gösterilmediği için sorgulanmaz da (şartname 18.1).
 */
export async function listInquiries(filters: InquiryFilters): Promise<InquiryListResult> {
  await requireAdmin();

  const where = buildWhere(filters);
  const page = Math.max(1, filters.page);

  const [total, rows] = await Promise.all([
    prisma.inquiry.count({ where }),
    prisma.inquiry.findMany({
      where,
      orderBy: buildOrderBy(filters.sort),
      skip: (page - 1) * INQUIRIES_PER_PAGE,
      take: INQUIRIES_PER_PAGE,
      select: {
        id: true,
        referenceNumber: true,
        type: true,
        status: true,
        fullName: true,
        companyName: true,
        createdAt: true,
        updatedAt: true,
        archivedAt: true,
        notificationStatus: true,
        _count: { select: { attachments: true } },
      },
    }),
  ]);

  return {
    items: rows.map((row) => ({
      id: row.id,
      referenceNumber: row.referenceNumber,
      type: row.type,
      status: row.status,
      fullName: row.fullName,
      companyName: row.companyName,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
      archivedAt: row.archivedAt,
      attachmentCount: row._count.attachments,
      notificationFailed: row.notificationStatus === "FAILED",
    })),
    total,
    page,
    pageCount: Math.max(1, Math.ceil(total / INQUIRIES_PER_PAGE)),
  };
}

// ---------------------------------------------------------------------------
// Panel: detay ve güncelleme
// ---------------------------------------------------------------------------

export async function getInquiryDetail(id: string) {
  await requireAdmin();

  return prisma.inquiry.findUnique({
    where: { id },
    include: {
      attachments: { orderBy: { createdAt: "asc" } },
      statusHistory: {
        orderBy: { createdAt: "desc" },
        include: { changedByAdmin: { select: { fullName: true } } },
      },
      internalNotes: {
        orderBy: { createdAt: "desc" },
        include: { createdByAdmin: { select: { fullName: true } } },
      },
    },
  });
}

export type InquiryDetail = NonNullable<Awaited<ReturnType<typeof getInquiryDetail>>>;

/** Durum değişikliği ve geçmiş kaydı (şartname 17.3). */
export async function changeInquiryStatus(id: string, input: unknown): Promise<InquiryStatus> {
  const admin = await requireAdmin();

  const parsed = statusChangeSchema.safeParse(input);

  if (!parsed.success) {
    throw new RuleError(parsed.error.issues[0]?.message ?? "Geçerli bir durum seçin.", "toStatus");
  }

  const inquiry = await prisma.inquiry.findUnique({
    where: { id },
    select: { id: true, status: true, archivedAt: true },
  });

  if (!inquiry) {
    throw new RuleError("Talep bulunamadı.", "form");
  }

  if (inquiry.archivedAt !== null) {
    throw new RuleError("Arşivlenmiş talebin durumu değiştirilemez.", "form");
  }

  if (!isValidStatusTransition(inquiry.status, parsed.data.toStatus)) {
    throw new RuleError("Talep zaten bu durumda.", "toStatus");
  }

  await prisma.$transaction([
    prisma.inquiry.update({ where: { id }, data: { status: parsed.data.toStatus } }),
    prisma.inquiryStatusHistory.create({
      data: {
        inquiryId: id,
        fromStatus: inquiry.status,
        toStatus: parsed.data.toStatus,
        note: parsed.data.note,
        changedByAdminId: admin.id,
      },
    }),
  ]);

  await recordAudit({
    action: "inquiry.status_change",
    entityType: "Inquiry",
    entityId: id,
    before: { status: inquiry.status },
    after: { status: parsed.data.toStatus },
  });

  return parsed.data.toStatus;
}

/** Yetkili iç notu (şartname 17.2, 28.16). */
export async function addInternalNote(id: string, input: unknown): Promise<void> {
  const admin = await requireAdmin();

  const parsed = internalNoteSchema.safeParse(input);

  if (!parsed.success) {
    throw new RuleError(parsed.error.issues[0]?.message ?? "Not geçersiz.", "body");
  }

  const exists = await prisma.inquiry.count({ where: { id } });

  if (exists === 0) {
    throw new RuleError("Talep bulunamadı.", "form");
  }

  await prisma.inquiryInternalNote.create({
    data: { inquiryId: id, body: parsed.data.body, createdByAdminId: admin.id },
  });
}

/**
 * Arşivleme (şartname 17.5).
 * Talepler silinmez; arşivlenir ve gerektiğinde arşivden çıkarılır.
 */
export async function setInquiryArchived(id: string, archived: boolean): Promise<void> {
  await requireAdmin();

  const inquiry = await prisma.inquiry.findUnique({ where: { id }, select: { id: true } });

  if (!inquiry) {
    throw new RuleError("Talep bulunamadı.", "form");
  }

  await prisma.inquiry.update({
    where: { id },
    data: { archivedAt: archived ? new Date() : null },
  });

  await recordAudit({
    action: archived ? "inquiry.archive" : "inquiry.restore",
    entityType: "Inquiry",
    entityId: id,
  });
}

export type BulkStatusResult = { changed: number; skipped: number };

/** Birden fazla talebin durumunu değiştirir (şartname 17.5). */
export async function applyBulkStatus(ids: string[], toStatus: string): Promise<BulkStatusResult> {
  await requireAdmin();

  const parsed = statusChangeSchema.safeParse({ toStatus, note: "" });

  if (!parsed.success) {
    throw new RuleError("Geçerli bir durum seçin.", "form");
  }

  if (ids.length === 0) {
    throw new RuleError("Önce en az bir talep seçin.", "form");
  }

  let changed = 0;
  let skipped = 0;

  for (const id of ids) {
    try {
      await changeInquiryStatus(id, { toStatus: parsed.data.toStatus, note: "" });
      changed += 1;
    } catch (error) {
      if (error instanceof RuleError) {
        skipped += 1;
        continue;
      }

      throw error;
    }
  }

  return { changed, skipped };
}

// ---------------------------------------------------------------------------
// Panel: ek dosya indirme ve dışa aktarma
// ---------------------------------------------------------------------------

export type AttachmentDownload = {
  data: Buffer;
  mimeType: string;
  filename: string;
};

/**
 * Ek dosya indirme (şartname 16.3).
 * Depolama anahtarı dışarıya verilmez; dosya yalnızca yetkili yöneticiye
 * kimlik üzerinden sunulur.
 */
export async function getAttachmentForDownload(
  attachmentId: string,
): Promise<AttachmentDownload | null> {
  // Yetkilendirme arayüzde değil serviste doğrulanır (şartname 27.3).
  await requireAdmin();

  const attachment = await prisma.inquiryAttachment.findUnique({ where: { id: attachmentId } });

  if (!attachment) {
    return null;
  }

  const data = await getStorageAdapter().read(attachment.privateStorageKey);

  return {
    data,
    mimeType: attachment.mimeType,
    filename: attachment.originalFilename,
  };
}

/** CSV hücresi; ayırıcı ve tırnak kaçışlanır. */
function csvCell(value: string | null): string {
  return `"${(value ?? "").replace(/"/g, '""')}"`;
}

const CSV_COLUMNS = [
  "Takip numarası",
  "Tür",
  "Durum",
  "Ad soyad",
  "Firma",
  "Telefon",
  "E-posta",
  "Konu",
  "İlgilenilen ürün",
  "Miktar",
  "Dönüş yöntemi",
  "Mesaj",
  "Dil",
  "Oluşturulma",
];

/** Filtrelenmiş talepleri CSV olarak dışa aktarır (şartname 17.5). */
export async function exportInquiriesCsv(filters: InquiryFilters): Promise<string> {
  await requireAdmin();

  const rows = await prisma.inquiry.findMany({
    where: buildWhere(filters),
    orderBy: buildOrderBy(filters.sort),
    take: 5000,
  });

  await recordAudit({
    action: "export.inquiries",
    entityType: "Inquiry",
    after: { adet: rows.length },
  });

  const lines = [CSV_COLUMNS.map(csvCell).join(",")];

  for (const row of rows) {
    lines.push(
      [
        row.referenceNumber,
        row.type,
        row.status,
        row.fullName,
        row.companyName,
        row.phone,
        row.email,
        row.subject,
        row.productInterest,
        row.quantity === null ? null : String(row.quantity),
        row.preferredContactMethod,
        row.message,
        row.locale,
        row.createdAt.toISOString(),
      ]
        .map(csvCell)
        .join(","),
    );
  }

  return lines.join("\r\n");
}
