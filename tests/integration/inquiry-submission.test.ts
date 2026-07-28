import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * Talep gönderim akışı entegrasyon testleri (şartname 16, 31, 39.2).
 *
 * Doğrulama, spam koruması, dosya güvenliği, kayıt ve bildirim davranışı
 * gerçek veritabanına karşı doğrulanır. Talep kaydının e-posta hatasından
 * etkilenmediği burada kanıtlanır (şartname 16.4).
 */

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: () => undefined,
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
const { submitInquiry } = await import("@/server/inquiries/service");
const { getStorageAdapter } = await import("@/server/media/storage");
const { clearMemoryOutbox, createMemoryAdapter, memoryOutbox, setEmailAdapterForTesting } =
  await import("@/server/email/adapter");
const { formSettingsSchema } = await import("@/server/settings/form-schemas");

type Submission = Parameters<typeof submitInquiry>[0];

/** Küçük ama geçerli bir PDF dosyası. */
const PDF_BYTES = Buffer.from("255044462d312e340a25454f460a", "hex");

function pdfFile(name = "malzeme-listesi.pdf", type = "application/pdf"): File {
  return new File([new Uint8Array(PDF_BYTES)], name, { type });
}

function bulkSubmission(overrides: Partial<Submission> = {}): Submission {
  return {
    kind: "bulk",
    locale: "tr",
    values: {
      fullName: "Ayşe Yılmaz",
      phone: "0532 000 00 00",
      email: "ayse@ornek.test",
      companyName: "Yılmaz İnşaat",
      productInterest: "PVC boru",
      requestType: "BULK_OFFER",
      quantity: "12,5",
      preferredContactMethod: "PHONE",
      message: "Şantiye için toplu fiyat teklifi almak istiyoruz.",
      consent: true,
    },
    files: [],
    honeypot: "",
    // Formun en kısa doldurma süresini geçmiş olması için geçmişe alınır.
    startedAt: String(Date.now() - 30_000),
    ipAddress: "203.0.113.10",
    sourceUrl: "http://localhost:3000/tr/toplu-alim",
    ...overrides,
  };
}

function contactSubmission(overrides: Partial<Submission> = {}): Submission {
  return {
    kind: "contact",
    locale: "en",
    values: {
      fullName: "John Smith",
      phone: "+90 212 000 00 00",
      email: "john@example.test",
      companyName: "",
      subject: "Supplier partnership",
      preferredContactMethod: "EMAIL",
      message: "We would like to discuss a supplier partnership with your store.",
      consent: true,
    },
    files: [],
    honeypot: "",
    startedAt: String(Date.now() - 30_000),
    ipAddress: "203.0.113.11",
    sourceUrl: "http://localhost:3000/en/contact",
    ...overrides,
  };
}

/** Test sırasında diske yazılan dosyalar sonradan temizlenir. */
const createdKeys: string[] = [];

/** Ayarları teste uygun değerlerle günceller. */
async function configure(overrides: Record<string, unknown> = {}, recipients: string[] = []) {
  const settings = await prisma.siteSettings.findFirst({ orderBy: { createdAt: "asc" } });
  const formSettings = formSettingsSchema.parse(overrides);

  if (settings) {
    await prisma.siteSettings.update({
      where: { id: settings.id },
      data: { formSettings, notificationEmails: recipients, companyName: "Örnek Yapı Market" },
    });

    return;
  }

  await prisma.siteSettings.create({
    data: {
      formSettings,
      notificationEmails: recipients,
      companyName: "Örnek Yapı Market",
      translations: { create: [{ locale: "TR" }, { locale: "EN" }] },
    },
  });
}

beforeEach(async () => {
  setEmailAdapterForTesting(null);
  clearMemoryOutbox();

  await prisma.inquiryStatusHistory.deleteMany();
  await prisma.inquiryInternalNote.deleteMany();
  await prisma.inquiryAttachment.deleteMany();
  await prisma.inquiry.deleteMany();
  await prisma.inquirySubmissionAttempt.deleteMany();

  await configure();
});

afterEach(() => {
  setEmailAdapterForTesting(null);
});

afterAll(async () => {
  const storage = getStorageAdapter();

  for (const key of createdKeys) {
    await storage.remove(key).catch(() => undefined);
  }

  await prisma.inquiryAttachment.deleteMany();
  await prisma.inquiry.deleteMany();
  await prisma.inquirySubmissionAttempt.deleteMany();
  await prisma.$disconnect();
});

describe("geçerli gönderim", () => {
  it("toplu alım talebini veritabanına yazar", async () => {
    const result = await submitInquiry(bulkSubmission());

    expect(result.status).toBe("success");

    const inquiry = await prisma.inquiry.findFirstOrThrow();

    expect(inquiry.type).toBe("BULK_PURCHASE");
    // Panelde "Yeni" olarak görünür (şartname 40.3).
    expect(inquiry.status).toBe("NEW");
    expect(inquiry.fullName).toBe("Ayşe Yılmaz");
    expect(inquiry.companyName).toBe("Yılmaz İnşaat");
    expect(inquiry.productInterest).toBe("PVC boru");
    expect(inquiry.requestType).toBe("BULK_OFFER");
    expect(String(inquiry.quantity)).toBe("12.5");
    expect(inquiry.locale).toBe("TR");
    expect(inquiry.consentAcceptedAt).not.toBeNull();
    expect(inquiry.archivedAt).toBeNull();
  });

  it("takip numarası üretir ve kullanıcıya döndürür", async () => {
    const result = await submitInquiry(bulkSubmission());

    expect(result.status === "success" && result.referenceNumber).toMatch(/^TLP-[0-9A-F]{10}$/);

    const inquiry = await prisma.inquiry.findFirstOrThrow();

    expect(result.status === "success" && result.referenceNumber).toBe(inquiry.referenceNumber);
  });

  it("iki talebin takip numarası farklıdır", async () => {
    const first = await submitInquiry(bulkSubmission());
    const second = await submitInquiry(
      bulkSubmission({ values: { ...bulkSubmission().values, email: "baska@ornek.test" } }),
    );

    expect(first.status === "success" && second.status === "success").toBe(true);

    const numbers = await prisma.inquiry.findMany({ select: { referenceNumber: true } });

    expect(new Set(numbers.map((row) => row.referenceNumber)).size).toBe(2);
  });

  it("genel iletişim talebini konu bilgisiyle yazar", async () => {
    const result = await submitInquiry(contactSubmission());

    expect(result.status).toBe("success");

    const inquiry = await prisma.inquiry.findFirstOrThrow();

    expect(inquiry.type).toBe("GENERAL_CONTACT");
    expect(inquiry.subject).toBe("Supplier partnership");
    expect(inquiry.productInterest).toBeNull();
    expect(inquiry.quantity).toBeNull();
    expect(inquiry.companyName).toBeNull();
    expect(inquiry.locale).toBe("EN");
  });
});

describe("geçersiz gönderim", () => {
  it("eksik alanlarda kayıt oluşturmaz ve alan hatalarını döndürür", async () => {
    const result = await submitInquiry(
      bulkSubmission({ values: { ...bulkSubmission().values, email: "", message: "kısa" } }),
    );

    expect(result.status).toBe("invalid");
    expect(result.status === "invalid" && Object.keys(result.fieldErrors)).toContain("email");
    expect(result.status === "invalid" && Object.keys(result.fieldErrors)).toContain("message");
    expect(await prisma.inquiry.count()).toBe(0);
  });

  it("gizlilik onayı verilmediyse reddeder", async () => {
    const result = await submitInquiry(
      bulkSubmission({ values: { ...bulkSubmission().values, consent: false } }),
    );

    expect(result.status).toBe("invalid");
    expect(await prisma.inquiry.count()).toBe(0);
  });

  it("İngilizce formda İngilizce hata döndürür", async () => {
    const result = await submitInquiry(
      contactSubmission({ values: { ...contactSubmission().values, email: "gecersiz" } }),
    );

    expect(result.status === "invalid" && result.fieldErrors.email?.[0]).toBe(
      "Enter a valid e-mail address.",
    );
  });

  it("şemada olmayan alanları yok sayar", async () => {
    const result = await submitInquiry(
      bulkSubmission({
        values: {
          ...bulkSubmission().values,
          status: "COMPLETED",
          referenceNumber: "TLP-SAHTE",
          archivedAt: new Date(),
          type: "TECHNICAL_SUPPORT",
        },
      }),
    );

    expect(result.status).toBe("success");

    const inquiry = await prisma.inquiry.findFirstOrThrow();

    expect(inquiry.status).toBe("NEW");
    expect(inquiry.type).toBe("BULK_PURCHASE");
    expect(inquiry.referenceNumber).not.toBe("TLP-SAHTE");
    expect(inquiry.archivedAt).toBeNull();
  });

  it("mesaj metnini HTML olarak yorumlamaz, olduğu gibi saklar", async () => {
    const script = '<script>alert("xss")</script> Lütfen fiyat gönderin.';

    await submitInquiry(
      bulkSubmission({ values: { ...bulkSubmission().values, message: script } }),
    );

    const inquiry = await prisma.inquiry.findFirstOrThrow();

    expect(inquiry.message).toBe(script);
  });
});

describe("spam koruması", () => {
  it("honeypot alanı doluysa kaydetmez", async () => {
    const result = await submitInquiry(bulkSubmission({ honeypot: "https://spam.test" }));

    expect(result).toEqual({ status: "rejected", reason: "honeypot" });
    expect(await prisma.inquiry.count()).toBe(0);
  });

  it("form çok hızlı gönderildiyse kaydetmez", async () => {
    const result = await submitInquiry(bulkSubmission({ startedAt: String(Date.now()) }));

    expect(result).toEqual({ status: "rejected", reason: "too-fast" });
    expect(await prisma.inquiry.count()).toBe(0);
  });

  it("aynı içerik kısa süre içinde tekrar gönderilemez", async () => {
    expect((await submitInquiry(bulkSubmission())).status).toBe("success");

    const second = await submitInquiry(bulkSubmission());

    expect(second).toEqual({ status: "rejected", reason: "duplicate" });
    expect(await prisma.inquiry.count()).toBe(1);
  });

  it("oran sınırı aşıldığında reddeder", async () => {
    await configure({ maxSubmissionsPerHour: 2, duplicateWindowMinutes: 0 });

    const base = bulkSubmission();

    for (let index = 0; index < 2; index += 1) {
      const result = await submitInquiry({
        ...base,
        values: { ...base.values, message: `Toplu teklif talebi numara ${index}.` },
      });

      expect(result.status).toBe("success");
    }

    const blocked = await submitInquiry({
      ...base,
      values: { ...base.values, message: "Üçüncü toplu teklif talebi." },
    });

    expect(blocked).toEqual({ status: "rejected", reason: "rate-limit" });
    expect(await prisma.inquiry.count()).toBe(2);
  });

  it("farklı IP adresi kendi hakkını kullanır", async () => {
    await configure({ maxSubmissionsPerHour: 1, duplicateWindowMinutes: 0 });

    expect((await submitInquiry(bulkSubmission())).status).toBe("success");

    const other = await submitInquiry(bulkSubmission({ ipAddress: "203.0.113.99" }));

    expect(other.status).toBe("success");
  });

  it("reddedilen gönderim oran sınırı kaydı bırakmaz", async () => {
    await submitInquiry(bulkSubmission({ honeypot: "bot" }));

    expect(await prisma.inquirySubmissionAttempt.count()).toBe(0);
  });
});

describe("ek dosya", () => {
  it("izin verilen dosyayı güvenli anahtarla saklar", async () => {
    const result = await submitInquiry(
      bulkSubmission({ files: [pdfFile("../../gizli liste.pdf")] }),
    );

    expect(result.status).toBe("success");

    const attachment = await prisma.inquiryAttachment.findFirstOrThrow();
    createdKeys.push(attachment.privateStorageKey);

    // Depolama anahtarı kullanıcı girdisinden bağımsızdır (şartname 16.3).
    expect(attachment.privateStorageKey).not.toContain("..");
    expect(attachment.privateStorageKey).not.toContain(" ");
    expect(attachment.privateStorageKey.startsWith("inquiries/")).toBe(true);
    expect(attachment.privateStorageKey.endsWith(".pdf")).toBe(true);
    // Gösterilen ad temizlenir.
    expect(attachment.originalFilename).toBe("gizli liste.pdf");
    expect(attachment.sizeBytes).toBe(PDF_BYTES.byteLength);

    const stored = await getStorageAdapter().read(attachment.privateStorageKey);
    expect(Buffer.from(stored).equals(PDF_BYTES)).toBe(true);
  });

  it("çalıştırılabilir dosyayı reddeder ve kayıt oluşturmaz", async () => {
    const result = await submitInquiry(
      bulkSubmission({
        files: [new File([new Uint8Array([1, 2, 3])], "zararli.exe", { type: "application/pdf" })],
      }),
    );

    expect(result.status).toBe("attachment-rejected");
    expect(await prisma.inquiry.count()).toBe(0);
    expect(await prisma.inquiryAttachment.count()).toBe(0);
  });

  it("boyut sınırını aşan dosyayı reddeder", async () => {
    const big = new File([new Uint8Array(11 * 1024 * 1024)], "buyuk.pdf", {
      type: "application/pdf",
    });

    const result = await submitInquiry(bulkSubmission({ files: [big] }));

    expect(result.status === "attachment-rejected" && result.rejection.reason).toBe("size");
    expect(await prisma.inquiry.count()).toBe(0);
  });

  it("dosya sayısı sınırını aşan gönderimi reddeder", async () => {
    const files = Array.from({ length: 6 }, (_, index) => pdfFile(`liste-${index}.pdf`));
    const result = await submitInquiry(bulkSubmission({ files }));

    expect(result.status === "attachment-rejected" && result.rejection.reason).toBe("count");
    expect(await prisma.inquiry.count()).toBe(0);
  });

  it("geçersiz gönderimde dosya diske yazılmaz", async () => {
    // Doğrulama hatası dosya yazılmadan önce oluşur; yetim dosya kalmaz.
    await submitInquiry(
      bulkSubmission({
        values: { ...bulkSubmission().values, email: "" },
        files: [pdfFile("yetim.pdf")],
      }),
    );

    expect(await prisma.inquiryAttachment.count()).toBe(0);
  });

  it("genel iletişim formunda dosya kabul edilmez", async () => {
    const result = await submitInquiry(contactSubmission({ files: [pdfFile()] }));

    expect(result.status).toBe("success");
    expect(await prisma.inquiryAttachment.count()).toBe(0);
  });

  it("birden fazla dosyayı birlikte saklar", async () => {
    const result = await submitInquiry(
      bulkSubmission({ files: [pdfFile("liste-1.pdf"), pdfFile("liste-2.pdf")] }),
    );

    expect(result.status).toBe("success");

    const attachments = await prisma.inquiryAttachment.findMany();
    createdKeys.push(...attachments.map((item) => item.privateStorageKey));

    expect(attachments).toHaveLength(2);
    expect(new Set(attachments.map((item) => item.privateStorageKey)).size).toBe(2);
  });
});

describe("bildirim", () => {
  it("alıcı tanımlıysa ve sağlayıcı çalışıyorsa gönderir", async () => {
    await configure({}, ["bildirim@ornek.test"]);
    setEmailAdapterForTesting(createMemoryAdapter());

    const result = await submitInquiry(bulkSubmission());

    expect(result.status === "success" && result.notification).toBe("SENT");

    const inquiry = await prisma.inquiry.findFirstOrThrow();

    expect(inquiry.notificationStatus).toBe("SENT");
    expect(inquiry.notificationError).toBeNull();
    expect(inquiry.notificationAttemptedAt).not.toBeNull();

    const sent = memoryOutbox();
    expect(sent).toHaveLength(1);
    expect(sent[0]?.to).toEqual(["bildirim@ornek.test"]);
    expect(sent[0]?.subject).toContain(inquiry.referenceNumber);
  });

  it("e-posta gönderimi başarısız olsa da talep kaydı korunur", async () => {
    await configure({}, ["bildirim@ornek.test"]);
    setEmailAdapterForTesting({
      name: "hatali",
      send: async () => {
        throw new Error("SMTP bağlantısı kurulamadı.");
      },
    });

    const result = await submitInquiry(bulkSubmission());

    // Kullanıcıya başarı gösterilir; kayıt yazılmıştır (şartname 16.4).
    expect(result.status).toBe("success");
    expect(result.status === "success" && result.notification).toBe("FAILED");

    const inquiry = await prisma.inquiry.findFirstOrThrow();

    expect(inquiry.status).toBe("NEW");
    expect(inquiry.notificationStatus).toBe("FAILED");
    expect(inquiry.notificationError).toContain("SMTP bağlantısı kurulamadı.");
  });

  it("sağlayıcı kapalıyken kayıt yazılır, bildirim atlanır", async () => {
    await configure({}, ["bildirim@ornek.test"]);

    const result = await submitInquiry(bulkSubmission());

    expect(result.status).toBe("success");

    const inquiry = await prisma.inquiry.findFirstOrThrow();

    expect(inquiry.notificationStatus).toBe("SKIPPED");
    expect(inquiry.notificationError).toContain("EMAIL_PROVIDER");
  });

  it("alıcı tanımlı değilse bildirim denenmez ama kayıt yazılır", async () => {
    setEmailAdapterForTesting(createMemoryAdapter());

    const result = await submitInquiry(bulkSubmission());

    expect(result.status).toBe("success");
    expect(memoryOutbox()).toHaveLength(0);

    const inquiry = await prisma.inquiry.findFirstOrThrow();

    expect(inquiry.notificationStatus).toBe("SKIPPED");
  });
});
