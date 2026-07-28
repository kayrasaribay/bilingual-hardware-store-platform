import { describe, expect, it } from "vitest";

import { escapeHtml, singleLine } from "@/lib/html";
import { safeDisplayFilename, validateAttachments } from "@/server/inquiries/attachments";
import { buildInquiryNotification } from "@/server/inquiries/notifications";
import { buildContentHash, checkSubmissionTiming } from "@/server/inquiries/spam";
import { formSettingsSchema, parseFormSettings } from "@/server/settings/form-schemas";

/**
 * Spam koruması, dosya güvenliği ve bildirim içeriği (şartname 16.3, 16.5,
 * 27.4, 27.5, 27.6, 31.1). Veritabanı gerektirmeyen kurallar burada test edilir.
 */

const settings = formSettingsSchema.parse({});

function file(name: string, type: string, size = 1024): File {
  return new File([new Uint8Array(size)], name, { type });
}

describe("form ayarları", () => {
  it("boş değerde şartnamedeki varsayılanlara düşer", () => {
    const parsed = parseFormSettings(undefined);

    // Şartname 16.3: varsayılan üst sınır 10 MB.
    expect(parsed.maxUploadMb).toBe(10);
    expect(parsed.attachmentsEnabled).toBe(true);
    expect(parsed.allowedFileTypes).toContain("pdf");
    expect(parsed.allowedFileTypes).toContain("xlsx");
  });

  it("bozuk kayıtta varsayılanlara düşer, hata fırlatmaz", () => {
    expect(parseFormSettings({ maxUploadMb: "çok" }).maxUploadMb).toBe(10);
    expect(parseFormSettings({ allowedFileTypes: ["exe"] }).allowedFileTypes).toContain("pdf");
  });

  it("kendi çıktısını tekrar okuyabilir", () => {
    // Ayarlar JSON olarak saklanıp geri okunur; şema kendi çıktısını kabul
    // etmezse panelden yapılan ayar sessizce varsayılana düşerdi.
    const saved = formSettingsSchema.parse({
      maxSubmissionsPerHour: 2,
      duplicateWindowMinutes: 0,
      privacyUrl: "",
      allowedFileTypes: ["pdf"],
    });

    const reread = parseFormSettings(JSON.parse(JSON.stringify(saved)));

    expect(reread.maxSubmissionsPerHour).toBe(2);
    expect(reread.duplicateWindowMinutes).toBe(0);
    expect(reread.privacyUrl).toBeNull();
    expect(reread.allowedFileTypes).toEqual(["pdf"]);
  });

  it("gizlilik bağlantısını kabul eder ve geçersiz bağlantıyı reddeder", () => {
    expect(formSettingsSchema.parse({ privacyUrl: "https://ornek.test/gizlilik" }).privacyUrl).toBe(
      "https://ornek.test/gizlilik",
    );
    expect(formSettingsSchema.safeParse({ privacyUrl: "javascript:alert(1)" }).success).toBe(false);
  });

  it("sınır dışı değerleri reddeder", () => {
    expect(formSettingsSchema.safeParse({ maxUploadMb: 500 }).success).toBe(false);
    expect(formSettingsSchema.safeParse({ maxFileCount: 0 }).success).toBe(false);
    expect(formSettingsSchema.safeParse({ allowedFileTypes: [] }).success).toBe(false);
  });
});

describe("honeypot", () => {
  it("gizli alan doluysa gönderimi reddeder", () => {
    const result = checkSubmissionTiming("bot", String(Date.now() - 60_000), settings);

    expect(result).toEqual({ accepted: false, reason: "honeypot" });
  });

  it("gizli alan boşsa engellemez", () => {
    const result = checkSubmissionTiming("  ", String(Date.now() - 60_000), settings);

    expect(result.accepted).toBe(true);
  });
});

describe("en kısa doldurma süresi", () => {
  const now = 1_800_000_000_000;

  it("çok hızlı gönderimi reddeder", () => {
    const result = checkSubmissionTiming("", String(now - 500), settings, now);

    expect(result).toEqual({ accepted: false, reason: "too-fast" });
  });

  it("yeterli süre geçtiyse kabul eder", () => {
    expect(checkSubmissionTiming("", String(now - 10_000), settings, now).accepted).toBe(true);
  });

  it("zaman damgası yoksa veya okunamıyorsa reddeder", () => {
    for (const value of ["", "abc", "0", "-5"]) {
      expect(checkSubmissionTiming("", value, settings, now).accepted).toBe(false);
    }
  });

  it("gelecekteki zaman damgasını reddeder", () => {
    expect(checkSubmissionTiming("", String(now + 60_000), settings, now).accepted).toBe(false);
  });

  it("süre kontrolü kapatıldığında engellemez", () => {
    const disabled = formSettingsSchema.parse({ minimumSubmitSeconds: 0 });

    expect(checkSubmissionTiming("", "", disabled, now).accepted).toBe(true);
  });
});

describe("tekrar gönderim özeti", () => {
  it("aynı içerik için aynı özeti üretir", () => {
    expect(buildContentHash(["bulk", "A@Ornek.Test", "mesaj"])).toBe(
      buildContentHash(["bulk", " a@ornek.test ", "mesaj"]),
    );
  });

  it("farklı içerik için farklı özet üretir", () => {
    expect(buildContentHash(["bulk", "a@ornek.test", "mesaj"])).not.toBe(
      buildContentHash(["bulk", "a@ornek.test", "başka mesaj"]),
    );
  });

  it("null değerleri güvenle işler", () => {
    expect(buildContentHash([null, "a@ornek.test"])).toHaveLength(64);
  });
});

describe("dosya adı güvenliği", () => {
  it("yol geçişi denemesini temizler", () => {
    expect(safeDisplayFilename("../../etc/passwd")).toBe("passwd");
    expect(safeDisplayFilename("..\\..\\windows\\system32.dll")).toBe("system32.dll");
    expect(safeDisplayFilename("liste/../../gizli.pdf")).toBe("gizli.pdf");
  });

  it("nokta yığınlarını sadeleştirir", () => {
    expect(safeDisplayFilename("liste...pdf")).toBe("liste.pdf");
  });

  it("boş ada varsayılan verir", () => {
    expect(safeDisplayFilename("   ")).toBe("dosya");
    expect(safeDisplayFilename("/")).toBe("dosya");
  });

  it("çok uzun adı kısaltır", () => {
    expect(safeDisplayFilename(`${"a".repeat(400)}.pdf`).length).toBeLessThanOrEqual(150);
  });
});

describe("ek dosya doğrulaması", () => {
  it("dosya seçilmediğinde kabul eder", () => {
    expect(validateAttachments([], settings)).toEqual({ accepted: true, files: [] });
  });

  it("izin verilen türü kabul eder", () => {
    const result = validateAttachments([file("liste.pdf", "application/pdf")], settings);

    expect(result.accepted).toBe(true);
  });

  it("çalıştırılabilir dosyayı reddeder", () => {
    const result = validateAttachments([file("zararli.exe", "application/x-msdownload")], settings);

    expect(result.accepted).toBe(false);
    expect(result.accepted === false && result.rejection.reason).toBe("type");
  });

  it("uzantısı uygun ama MIME türü uygun olmayan dosyayı reddeder", () => {
    const result = validateAttachments([file("liste.pdf", "application/x-msdownload")], settings);

    expect(result.accepted).toBe(false);
    expect(result.accepted === false && result.rejection.reason).toBe("type");
  });

  it("MIME türü uygun ama uzantısı uygun olmayan dosyayı reddeder", () => {
    const result = validateAttachments([file("zararli.exe", "application/pdf")], settings);

    expect(result.accepted).toBe(false);
  });

  it("çift uzantılı dosyada son uzantıya bakar", () => {
    const result = validateAttachments([file("liste.pdf.exe", "application/pdf")], settings);

    expect(result.accepted).toBe(false);
  });

  it("boyut sınırını aşan dosyayı reddeder", () => {
    const big = file("liste.pdf", "application/pdf", 11 * 1024 * 1024);
    const result = validateAttachments([big], settings);

    expect(result.accepted).toBe(false);
    expect(result.accepted === false && result.rejection.reason).toBe("size");
  });

  it("dosya sayısı sınırını aşan gönderimi reddeder", () => {
    const files = Array.from({ length: 6 }, (_, index) =>
      file(`liste-${index}.pdf`, "application/pdf"),
    );
    const result = validateAttachments(files, settings);

    expect(result.accepted).toBe(false);
    expect(result.accepted === false && result.rejection.reason).toBe("count");
  });

  it("boş dosyayı reddeder", () => {
    const result = validateAttachments([file("liste.pdf", "application/pdf", 0)], settings);

    expect(result.accepted).toBe(false);
    expect(result.accepted === false && result.rejection.reason).toBe("empty");
  });

  it("yükleme kapalıyken reddeder", () => {
    const disabled = formSettingsSchema.parse({ attachmentsEnabled: false });
    const result = validateAttachments([file("liste.pdf", "application/pdf")], disabled);

    expect(result.accepted).toBe(false);
    expect(result.accepted === false && result.rejection.reason).toBe("disabled");
  });

  it("ayarlarda kapatılan türü reddeder", () => {
    const restricted = formSettingsSchema.parse({ allowedFileTypes: ["pdf"] });
    const result = validateAttachments(
      [file("liste.xlsx", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")],
      restricted,
    );

    expect(result.accepted).toBe(false);
  });
});

describe("HTML kaçışı", () => {
  it("betik etiketini metne çevirir", () => {
    expect(escapeHtml('<script>alert("x")</script>')).toBe(
      "&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;",
    );
  });

  it("satır sonlarını tek satıra indirger", () => {
    expect(singleLine("Konu\r\nBcc: kurban@ornek.test")).toBe("Konu Bcc: kurban@ornek.test");
  });
});

describe("bildirim iletisi", () => {
  const inquiry = {
    id: "11111111-1111-1111-1111-111111111111",
    referenceNumber: "TLP-ABCDEF0123",
    type: "BULK_PURCHASE" as const,
    fullName: '<img src=x onerror="alert(1)">',
    companyName: null,
    phone: "0532 000 00 00",
    email: "ayse@ornek.test",
    preferredContactMethod: "PHONE" as const,
    productInterest: "PVC boru",
    requestType: "BULK_OFFER" as const,
    quantity: null,
    subject: null,
    message: "Merhaba\nToplu teklif istiyoruz.",
    locale: "TR" as const,
  };

  const message = buildInquiryNotification({
    inquiry,
    companyName: "Örnek Yapı Market",
    attachmentCount: 2,
    recipients: ["bildirim@ornek.test"],
  });

  it("konu satırında firma adı, tür ve takip numarası bulunur", () => {
    expect(message.subject).toBe("[Örnek Yapı Market] Yeni Toplu Alım Talebi - TLP-ABCDEF0123");
  });

  it("şartname 31.1'deki alanları içerir", () => {
    for (const part of [
      "TLP-ABCDEF0123",
      "0532 000 00 00",
      "ayse@ornek.test",
      "PVC boru",
      "Telefon",
      "Toplu teklif istiyoruz.",
    ]) {
      expect(message.text).toContain(part);
    }
  });

  it("kullanıcı girdisini HTML gövdesinde kaçırır", () => {
    expect(message.html).not.toContain("<img src=x");
    expect(message.html).toContain("&lt;img src=x");
  });

  it("ek dosyayı iletiye eklemez, panel bağlantısı verir", () => {
    expect(message.text).toContain("2 adet");
    expect(message.text).toContain("/admin/requests/11111111-1111-1111-1111-111111111111");
  });
});
