import { createHash, randomBytes } from "node:crypto";

import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * Talep yönetimi entegrasyon testleri (şartname 17, 27.3, 39.2).
 *
 * Yetkilendirme, listeleme, filtreleme, sayfalama, durum geçişleri, durum
 * geçmişi, iç notlar, arşivleme, dışa aktarma ve güvenli dosya indirme gerçek
 * veritabanına karşı doğrulanır.
 */

const sessionCookie: { value: string | undefined } = { value: undefined };

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) =>
      sessionCookie.value === undefined ? undefined : { name, value: sessionCookie.value },
    set: () => undefined,
    delete: () => undefined,
  }),
}));

vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`REDIRECT:${url}`);
  },
}));

const { prisma } = await import("@/lib/db/client");
const {
  addInternalNote,
  applyBulkStatus,
  changeInquiryStatus,
  exportInquiriesCsv,
  getAttachmentForDownload,
  getInquiryDetail,
  listInquiries,
  setInquiryArchived,
} = await import("@/server/inquiries/service");
const { getStorageAdapter } = await import("@/server/media/storage");

type Filters = Parameters<typeof listInquiries>[0];

function filters(overrides: Partial<Filters> = {}): Filters {
  return {
    type: null,
    status: null,
    search: "",
    phone: "",
    email: "",
    dateFrom: "",
    dateTo: "",
    includeArchived: false,
    sort: "yeni",
    page: 1,
    ...overrides,
  };
}

async function signIn() {
  const admin = await prisma.adminUser.create({
    data: {
      fullName: "Talep Testi",
      username: `talep-${randomBytes(4).toString("hex")}`,
      email: `talep-${randomBytes(4).toString("hex")}@ornek.test`,
      passwordHash: "test-ozet",
    },
  });

  const token = randomBytes(32).toString("base64url");

  await prisma.adminSession.create({
    data: {
      tokenHash: createHash("sha256").update(token).digest("hex"),
      adminUserId: admin.id,
      expiresAt: new Date(Date.now() + 60 * 60 * 1000),
    },
  });

  sessionCookie.value = token;
  return admin;
}

let counter = 0;

async function createInquiry(overrides: Record<string, unknown> = {}) {
  counter += 1;

  return prisma.inquiry.create({
    data: {
      referenceNumber: `TLP-TEST${String(counter).padStart(6, "0")}`,
      type: "BULK_PURCHASE",
      fullName: "Ayşe Yılmaz",
      phone: "0532 000 00 00",
      email: "ayse@ornek.test",
      companyName: "Yılmaz İnşaat",
      productInterest: "PVC boru",
      requestType: "BULK_OFFER",
      preferredContactMethod: "PHONE",
      message: "Şantiye için toplu fiyat teklifi almak istiyoruz.",
      locale: "TR",
      consentAcceptedAt: new Date(),
      ...overrides,
    },
  });
}

const createdKeys: string[] = [];

beforeEach(async () => {
  sessionCookie.value = undefined;

  await prisma.inquiryStatusHistory.deleteMany();
  await prisma.inquiryInternalNote.deleteMany();
  await prisma.inquiryAttachment.deleteMany();
  await prisma.inquiry.deleteMany();
  await prisma.adminSession.deleteMany();
  await prisma.adminUser.deleteMany();
});

afterAll(async () => {
  const storage = getStorageAdapter();

  for (const key of createdKeys) {
    await storage.remove(key).catch(() => undefined);
  }

  await prisma.inquiryAttachment.deleteMany();
  await prisma.inquiry.deleteMany();
  await prisma.adminSession.deleteMany();
  await prisma.adminUser.deleteMany();
  await prisma.$disconnect();
});

describe("yetkilendirme", () => {
  it("oturum yokken tüm talep işlemlerini reddeder", async () => {
    const inquiry = await createInquiry();

    await expect(listInquiries(filters())).rejects.toThrow("REDIRECT:/admin/login");
    await expect(getInquiryDetail(inquiry.id)).rejects.toThrow("REDIRECT:/admin/login");
    await expect(
      changeInquiryStatus(inquiry.id, { toStatus: "COMPLETED", note: "" }),
    ).rejects.toThrow("REDIRECT:/admin/login");
    await expect(addInternalNote(inquiry.id, { body: "not" })).rejects.toThrow(
      "REDIRECT:/admin/login",
    );
    await expect(setInquiryArchived(inquiry.id, true)).rejects.toThrow("REDIRECT:/admin/login");
    await expect(applyBulkStatus([inquiry.id], "COMPLETED")).rejects.toThrow(
      "REDIRECT:/admin/login",
    );
    await expect(exportInquiriesCsv(filters())).rejects.toThrow("REDIRECT:/admin/login");
  });

  it("yetkisiz istek talebi değiştirmez", async () => {
    const inquiry = await createInquiry();

    await expect(
      changeInquiryStatus(inquiry.id, { toStatus: "COMPLETED", note: "" }),
    ).rejects.toThrow();

    const unchanged = await prisma.inquiry.findUniqueOrThrow({ where: { id: inquiry.id } });

    expect(unchanged.status).toBe("NEW");
    expect(await prisma.inquiryStatusHistory.count()).toBe(0);
  });

  it("oturum yokken ek dosya indirilemez", async () => {
    const inquiry = await createInquiry();
    const attachment = await prisma.inquiryAttachment.create({
      data: {
        inquiryId: inquiry.id,
        storageProvider: "local",
        privateStorageKey: "inquiries/2026/olmayan.pdf",
        originalFilename: "liste.pdf",
        mimeType: "application/pdf",
        sizeBytes: 10,
      },
    });

    await expect(getAttachmentForDownload(attachment.id)).rejects.toThrow("REDIRECT:/admin/login");
  });
});

describe("listeleme ve filtreleme", () => {
  it("yeni talepleri en üstte gösterir", async () => {
    await signIn();

    const older = await createInquiry({ createdAt: new Date("2026-01-01T10:00:00Z") });
    const newer = await createInquiry({ createdAt: new Date("2026-06-01T10:00:00Z") });

    const result = await listInquiries(filters());

    expect(result.items.map((item) => item.id)).toEqual([newer.id, older.id]);
  });

  it("eski sıralamasında tersine çevirir", async () => {
    await signIn();

    const older = await createInquiry({ createdAt: new Date("2026-01-01T10:00:00Z") });
    await createInquiry({ createdAt: new Date("2026-06-01T10:00:00Z") });

    const result = await listInquiries(filters({ sort: "eski" }));

    expect(result.items[0]?.id).toBe(older.id);
  });

  it("türe göre filtreler", async () => {
    await signIn();

    await createInquiry();
    const contact = await createInquiry({ type: "GENERAL_CONTACT", subject: "Konu" });

    const result = await listInquiries(filters({ type: "GENERAL_CONTACT" }));

    expect(result.total).toBe(1);
    expect(result.items[0]?.id).toBe(contact.id);
  });

  it("duruma göre filtreler", async () => {
    await signIn();

    await createInquiry();
    const done = await createInquiry({ status: "COMPLETED" });

    const result = await listInquiries(filters({ status: "COMPLETED" }));

    expect(result.items.map((item) => item.id)).toEqual([done.id]);
  });

  it("ad, firma ve takip numarasında arar", async () => {
    await signIn();

    const target = await createInquiry({ fullName: "Mehmet Demir", companyName: "Demir Yapı" });
    await createInquiry({ fullName: "Ayşe Yılmaz", companyName: "Yılmaz İnşaat" });

    expect((await listInquiries(filters({ search: "mehmet" }))).items[0]?.id).toBe(target.id);
    expect((await listInquiries(filters({ search: "demir yapı" }))).items[0]?.id).toBe(target.id);
    expect((await listInquiries(filters({ search: target.referenceNumber }))).total).toBe(1);
  });

  it("telefon ve e-postaya göre filtreler", async () => {
    await signIn();

    const target = await createInquiry({ phone: "0555 111 22 33", email: "hedef@ornek.test" });
    await createInquiry();

    expect((await listInquiries(filters({ phone: "555 111" }))).items[0]?.id).toBe(target.id);
    expect((await listInquiries(filters({ email: "HEDEF@ornek.test" }))).items[0]?.id).toBe(
      target.id,
    );
  });

  it("tarih aralığına göre filtreler", async () => {
    await signIn();

    await createInquiry({ createdAt: new Date("2026-01-15T10:00:00Z") });
    const inRange = await createInquiry({ createdAt: new Date("2026-03-15T10:00:00Z") });
    await createInquiry({ createdAt: new Date("2026-06-15T10:00:00Z") });

    const result = await listInquiries(filters({ dateFrom: "2026-03-01", dateTo: "2026-03-31" }));

    expect(result.items.map((item) => item.id)).toEqual([inRange.id]);
  });

  it("geçersiz tarih değerini yok sayar", async () => {
    await signIn();
    await createInquiry();

    const result = await listInquiries(filters({ dateFrom: "bugün", dateTo: "2026/03/31" }));

    expect(result.total).toBe(1);
  });

  it("arşivlenmiş talepleri varsayılan olarak gizler", async () => {
    await signIn();

    await createInquiry();
    await createInquiry({ archivedAt: new Date() });

    expect((await listInquiries(filters())).total).toBe(1);
    expect((await listInquiries(filters({ includeArchived: true }))).total).toBe(2);
  });

  it("sayfalama uygular", async () => {
    await signIn();

    for (let index = 0; index < 22; index += 1) {
      await createInquiry();
    }

    const first = await listInquiries(filters());
    const second = await listInquiries(filters({ page: 2 }));

    expect(first.items).toHaveLength(20);
    expect(second.items).toHaveLength(2);
    expect(second.pageCount).toBe(2);
    expect(second.total).toBe(22);
  });

  it("listede hassas iletişim bilgisi taşımaz", async () => {
    await signIn();
    await createInquiry();

    const [item] = (await listInquiries(filters())).items;

    expect(item).toBeDefined();
    expect(JSON.stringify(item)).not.toContain("ayse@ornek.test");
    expect(JSON.stringify(item)).not.toContain("0532 000 00 00");
    expect(JSON.stringify(item)).not.toContain("toplu fiyat teklifi");
  });
});

describe("durum yönetimi", () => {
  it("geçerli geçişi uygular ve geçmişe yazar", async () => {
    const admin = await signIn();
    const inquiry = await createInquiry();

    await changeInquiryStatus(inquiry.id, { toStatus: "IN_PROGRESS", note: "Müşteri arandı." });

    const updated = await prisma.inquiry.findUniqueOrThrow({ where: { id: inquiry.id } });
    const history = await prisma.inquiryStatusHistory.findMany({
      where: { inquiryId: inquiry.id },
    });

    expect(updated.status).toBe("IN_PROGRESS");
    expect(history).toHaveLength(1);
    expect(history[0]?.fromStatus).toBe("NEW");
    expect(history[0]?.toStatus).toBe("IN_PROGRESS");
    expect(history[0]?.note).toBe("Müşteri arandı.");
    expect(history[0]?.changedByAdminId).toBe(admin.id);
  });

  it("aynı duruma geçişi reddeder", async () => {
    await signIn();
    const inquiry = await createInquiry();

    await expect(changeInquiryStatus(inquiry.id, { toStatus: "NEW", note: "" })).rejects.toThrow(
      "Talep zaten bu durumda.",
    );
    expect(await prisma.inquiryStatusHistory.count()).toBe(0);
  });

  it("bilinmeyen durumu reddeder", async () => {
    await signIn();
    const inquiry = await createInquiry();

    await expect(
      changeInquiryStatus(inquiry.id, { toStatus: "SILINDI", note: "" }),
    ).rejects.toThrow();

    const unchanged = await prisma.inquiry.findUniqueOrThrow({ where: { id: inquiry.id } });
    expect(unchanged.status).toBe("NEW");
  });

  it("arşivlenmiş talebin durumunu değiştirmez", async () => {
    await signIn();
    const inquiry = await createInquiry({ archivedAt: new Date() });

    await expect(
      changeInquiryStatus(inquiry.id, { toStatus: "COMPLETED", note: "" }),
    ).rejects.toThrow("Arşivlenmiş talebin durumu değiştirilemez.");
  });

  it("olmayan talebi reddeder", async () => {
    await signIn();

    await expect(
      changeInquiryStatus("11111111-1111-1111-1111-111111111111", {
        toStatus: "COMPLETED",
        note: "",
      }),
    ).rejects.toThrow("Talep bulunamadı.");
  });

  it("ardışık geçişlerin tamamını geçmişte tutar", async () => {
    await signIn();
    const inquiry = await createInquiry();

    await changeInquiryStatus(inquiry.id, { toStatus: "IN_PROGRESS", note: "" });
    await changeInquiryStatus(inquiry.id, { toStatus: "COMPLETED", note: "" });

    const history = await prisma.inquiryStatusHistory.findMany({
      where: { inquiryId: inquiry.id },
      orderBy: { createdAt: "asc" },
    });

    expect(history.map((entry) => entry.toStatus)).toEqual(["IN_PROGRESS", "COMPLETED"]);
  });

  it("toplu durum değişikliğinde uygun olmayanları atlar", async () => {
    await signIn();

    const first = await createInquiry();
    const second = await createInquiry();
    const already = await createInquiry({ status: "COMPLETED" });

    const result = await applyBulkStatus([first.id, second.id, already.id], "COMPLETED");

    expect(result).toEqual({ changed: 2, skipped: 1 });
    expect(await prisma.inquiry.count({ where: { status: "COMPLETED" } })).toBe(3);
  });

  it("seçim boşsa toplu işlemi reddeder", async () => {
    await signIn();

    await expect(applyBulkStatus([], "COMPLETED")).rejects.toThrow("Önce en az bir talep seçin.");
  });
});

describe("iç notlar", () => {
  it("notu yöneticiyle birlikte kaydeder", async () => {
    const admin = await signIn();
    const inquiry = await createInquiry();

    await addInternalNote(inquiry.id, { body: "  Müşteriye teklif gönderildi.  " });

    const notes = await prisma.inquiryInternalNote.findMany({ where: { inquiryId: inquiry.id } });

    expect(notes).toHaveLength(1);
    expect(notes[0]?.body).toBe("Müşteriye teklif gönderildi.");
    expect(notes[0]?.createdByAdminId).toBe(admin.id);
  });

  it("boş notu reddeder", async () => {
    await signIn();
    const inquiry = await createInquiry();

    await expect(addInternalNote(inquiry.id, { body: "   " })).rejects.toThrow();
    expect(await prisma.inquiryInternalNote.count()).toBe(0);
  });

  it("olmayan talebe not eklemez", async () => {
    await signIn();

    await expect(
      addInternalNote("11111111-1111-1111-1111-111111111111", { body: "not" }),
    ).rejects.toThrow("Talep bulunamadı.");
  });

  it("detay ekranı notları ve geçmişi birlikte döndürür", async () => {
    await signIn();
    const inquiry = await createInquiry();

    await changeInquiryStatus(inquiry.id, { toStatus: "IN_PROGRESS", note: "İlk temas." });
    await addInternalNote(inquiry.id, { body: "Teklif hazırlanıyor." });

    const detail = await getInquiryDetail(inquiry.id);

    expect(detail?.statusHistory).toHaveLength(1);
    expect(detail?.internalNotes).toHaveLength(1);
    expect(detail?.statusHistory[0]?.changedByAdmin?.fullName).toBe("Talep Testi");
    expect(detail?.internalNotes[0]?.createdByAdmin?.fullName).toBe("Talep Testi");
  });
});

describe("arşivleme", () => {
  it("talebi arşivler ve geri alır", async () => {
    await signIn();
    const inquiry = await createInquiry();

    await setInquiryArchived(inquiry.id, true);
    expect(
      (await prisma.inquiry.findUniqueOrThrow({ where: { id: inquiry.id } })).archivedAt,
    ).not.toBeNull();

    await setInquiryArchived(inquiry.id, false);
    expect(
      (await prisma.inquiry.findUniqueOrThrow({ where: { id: inquiry.id } })).archivedAt,
    ).toBeNull();
  });

  it("arşivleme kaydı silmez", async () => {
    await signIn();
    const inquiry = await createInquiry();

    await setInquiryArchived(inquiry.id, true);

    expect(await prisma.inquiry.count({ where: { id: inquiry.id } })).toBe(1);
  });
});

describe("güvenli dosya indirme", () => {
  it("yetkili yönetici dosyayı indirebilir", async () => {
    await signIn();

    const inquiry = await createInquiry();
    const storage = getStorageAdapter();
    const key = `inquiries/test/${randomBytes(6).toString("hex")}.pdf`;
    const data = Buffer.from("255044462d312e34", "hex");

    await storage.save(key, data, "application/pdf");
    createdKeys.push(key);

    const attachment = await prisma.inquiryAttachment.create({
      data: {
        inquiryId: inquiry.id,
        storageProvider: storage.name,
        privateStorageKey: key,
        originalFilename: "malzeme-listesi.pdf",
        mimeType: "application/pdf",
        sizeBytes: data.byteLength,
      },
    });

    const download = await getAttachmentForDownload(attachment.id);

    expect(download).not.toBeNull();
    expect(download && Buffer.from(download.data).equals(data)).toBe(true);
    expect(download?.filename).toBe("malzeme-listesi.pdf");
  });

  it("olmayan dosya için null döner", async () => {
    await signIn();

    expect(await getAttachmentForDownload("11111111-1111-1111-1111-111111111111")).toBeNull();
  });

  it("depolama anahtarı kök klasör dışına çıkamaz", async () => {
    await signIn();

    const inquiry = await createInquiry();
    const attachment = await prisma.inquiryAttachment.create({
      data: {
        inquiryId: inquiry.id,
        storageProvider: "local",
        privateStorageKey: "../../../etc/passwd",
        originalFilename: "passwd",
        mimeType: "application/pdf",
        sizeBytes: 1,
      },
    });

    await expect(getAttachmentForDownload(attachment.id)).rejects.toThrow("Geçersiz dosya yolu.");
  });
});

describe("CSV dışa aktarma", () => {
  it("filtrelenmiş talepleri başlık satırıyla verir", async () => {
    await signIn();

    await createInquiry({ fullName: "Mehmet Demir" });
    await createInquiry({ fullName: "Ayşe Yılmaz", type: "GENERAL_CONTACT", subject: "Konu" });

    const csv = await exportInquiriesCsv(filters({ type: "GENERAL_CONTACT" }));
    const lines = csv.split("\r\n");

    expect(lines[0]).toContain("Takip numarası");
    expect(lines).toHaveLength(2);
    expect(lines[1]).toContain("Ayşe Yılmaz");
    expect(lines[1]).not.toContain("Mehmet Demir");
  });

  it("tırnak içeren değerleri kaçırır", async () => {
    await signIn();

    await createInquiry({ fullName: 'Ay"şe' });

    const csv = await exportInquiriesCsv(filters());

    expect(csv).toContain('"Ay""şe"');
  });
});
