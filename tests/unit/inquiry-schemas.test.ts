import { describe, expect, it } from "vitest";

import { toFieldErrors } from "@/lib/validation/field-errors";
import {
  bulkInquirySchema,
  contactInquirySchema,
  internalNoteSchema,
  statusChangeSchema,
} from "@/server/inquiries/schemas";

/**
 * Form doğrulama kuralları (şartname 16.1, 16.2, 30.1, 30.4).
 * Hata mesajlarının dili ve zorunlu alanlar burada doğrulanır.
 */

function bulkValues(overrides: Record<string, unknown> = {}) {
  return {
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
    ...overrides,
  };
}

function contactValues(overrides: Record<string, unknown> = {}) {
  return {
    fullName: "John Smith",
    phone: "+90 212 000 00 00",
    email: "john@example.test",
    companyName: "",
    subject: "Supplier partnership",
    preferredContactMethod: "EMAIL",
    message: "We would like to discuss a supplier partnership with your store.",
    consent: true,
    ...overrides,
  };
}

describe("toplu alım formu", () => {
  it("geçerli veriyi kabul eder ve alanları normalize eder", () => {
    const parsed = bulkInquirySchema("tr").safeParse(
      bulkValues({ fullName: "  Ayşe Yılmaz  ", phone: "0532   000   00 00" }),
    );

    expect(parsed.success).toBe(true);

    if (!parsed.success) {
      return;
    }

    // Baş ve son boşluklar temizlenir (şartname 30.1).
    expect(parsed.data.fullName).toBe("Ayşe Yılmaz");
    // Telefonun anlamı bozulmadan sadeleştirilir.
    expect(parsed.data.phone).toBe("0532 000 00 00");
    // Ondalık ayırıcı normalize edilir.
    expect(parsed.data.quantity).toBe("12.5");
  });

  it("miktar isteğe bağlıdır", () => {
    const parsed = bulkInquirySchema("tr").safeParse(bulkValues({ quantity: "" }));

    expect(parsed.success).toBe(true);
    expect(parsed.success && parsed.data.quantity).toBeNull();
  });

  it("sıfır veya negatif miktarı reddeder", () => {
    for (const quantity of ["0", "-3", "abc"]) {
      expect(bulkInquirySchema("tr").safeParse(bulkValues({ quantity })).success).toBe(false);
    }
  });

  it("firma adı boşsa null olur", () => {
    const parsed = bulkInquirySchema("tr").safeParse(bulkValues({ companyName: "   " }));

    expect(parsed.success && parsed.data.companyName).toBeNull();
  });

  it("zorunlu alanlar eksikse her biri için hata döndürür", () => {
    const parsed = bulkInquirySchema("tr").safeParse({
      fullName: "",
      phone: "",
      email: "",
      companyName: "",
      productInterest: "",
      requestType: "",
      quantity: "",
      preferredContactMethod: "",
      message: "",
      consent: false,
    });

    expect(parsed.success).toBe(false);

    if (parsed.success) {
      return;
    }

    const errors = toFieldErrors(parsed.error.issues);

    for (const field of [
      "fullName",
      "phone",
      "email",
      "productInterest",
      "requestType",
      "preferredContactMethod",
      "message",
      "consent",
    ]) {
      expect(errors[field]?.length ?? 0).toBeGreaterThan(0);
    }
  });

  it("bilinmeyen talep türünü reddeder", () => {
    expect(bulkInquirySchema("tr").safeParse(bulkValues({ requestType: "HACK" })).success).toBe(
      false,
    );
  });

  it("şemada olmayan alanları sonuca taşımaz", () => {
    const parsed = bulkInquirySchema("tr").safeParse(
      bulkValues({ status: "COMPLETED", referenceNumber: "TLP-SAHTE", isAdmin: true }),
    );

    expect(parsed.success).toBe(true);
    expect(parsed.success && "status" in parsed.data).toBe(false);
    expect(parsed.success && "referenceNumber" in parsed.data).toBe(false);
  });
});

describe("genel iletişim formu", () => {
  it("geçerli veriyi kabul eder", () => {
    expect(contactInquirySchema("en").safeParse(contactValues()).success).toBe(true);
  });

  it("konu zorunludur", () => {
    const parsed = contactInquirySchema("en").safeParse(contactValues({ subject: "" }));

    expect(parsed.success).toBe(false);
  });

  it("toplu alım alanlarını içermez", () => {
    const parsed = contactInquirySchema("tr").safeParse(
      contactValues({ productInterest: "boru", quantity: "5" }),
    );

    expect(parsed.success).toBe(true);
    expect(parsed.success && "productInterest" in parsed.data).toBe(false);
    expect(parsed.success && "quantity" in parsed.data).toBe(false);
  });
});

describe("e-posta ve telefon kuralları", () => {
  it("geçersiz e-posta biçimini reddeder", () => {
    for (const email of ["ayse", "ayse@", "@ornek.test", "ayse ornek.test"]) {
      expect(bulkInquirySchema("tr").safeParse(bulkValues({ email })).success).toBe(false);
    }
  });

  it("e-posta başlık enjeksiyonu denemesini reddeder", () => {
    const parsed = bulkInquirySchema("tr").safeParse({
      ...bulkValues(),
      email: "ayse@ornek.test\nBcc: kurban@ornek.test",
    });

    expect(parsed.success).toBe(false);
  });

  it("harf içeren veya çok kısa telefonu reddeder", () => {
    for (const phone of ["telefon", "123", "05a2 000"]) {
      expect(bulkInquirySchema("tr").safeParse(bulkValues({ phone })).success).toBe(false);
    }
  });

  it("uluslararası ve parantezli telefonu kabul eder", () => {
    for (const phone of ["+90 (212) 000-0000", "0212 000 00 00"]) {
      expect(bulkInquirySchema("tr").safeParse(bulkValues({ phone })).success).toBe(true);
    }
  });
});

describe("mesaj uzunluğu", () => {
  it("çok kısa mesajı reddeder", () => {
    expect(bulkInquirySchema("tr").safeParse(bulkValues({ message: "kısa" })).success).toBe(false);
  });

  it("aşırı uzun mesajı reddeder", () => {
    const long = "a".repeat(2001);

    expect(bulkInquirySchema("tr").safeParse(bulkValues({ message: long })).success).toBe(false);
  });
});

describe("gizlilik onayı", () => {
  it("onay verilmediyse reddeder", () => {
    for (const consent of [false, undefined, "on", null]) {
      expect(bulkInquirySchema("tr").safeParse(bulkValues({ consent })).success).toBe(false);
      expect(contactInquirySchema("tr").safeParse(contactValues({ consent })).success).toBe(false);
    }
  });
});

describe("hata mesajlarının dili", () => {
  it("Türkçe formda Türkçe mesaj döner", () => {
    const parsed = bulkInquirySchema("tr").safeParse(bulkValues({ email: "gecersiz" }));

    expect(parsed.success).toBe(false);
    expect(parsed.success ? "" : toFieldErrors(parsed.error.issues).email?.[0]).toBe(
      "Geçerli bir e-posta adresi girin.",
    );
  });

  it("İngilizce formda İngilizce mesaj döner", () => {
    const parsed = contactInquirySchema("en").safeParse(contactValues({ email: "invalid" }));

    expect(parsed.success).toBe(false);
    expect(parsed.success ? "" : toFieldErrors(parsed.error.issues).email?.[0]).toBe(
      "Enter a valid e-mail address.",
    );
  });

  it("İngilizce formda Türkçe sistem metni görünmez", () => {
    const parsed = contactInquirySchema("en").safeParse({
      fullName: "",
      phone: "",
      email: "",
      companyName: "",
      subject: "",
      preferredContactMethod: "",
      message: "",
      consent: false,
    });

    expect(parsed.success).toBe(false);

    if (parsed.success) {
      return;
    }

    const combined = parsed.error.issues.map((issue) => issue.message).join(" ");

    expect(combined).not.toMatch(/[çğıöşüÇĞİÖŞÜ]/);
    expect(combined).not.toContain("zorunludur");
  });
});

describe("panel şemaları", () => {
  it("boş iç notu reddeder", () => {
    expect(internalNoteSchema.safeParse({ body: "   " }).success).toBe(false);
  });

  it("iç notun baştaki boşluklarını temizler", () => {
    const parsed = internalNoteSchema.safeParse({ body: "  Müşteri arandı.  " });

    expect(parsed.success && parsed.data.body).toBe("Müşteri arandı.");
  });

  it("bilinmeyen durumu reddeder", () => {
    expect(statusChangeSchema.safeParse({ toStatus: "DONE", note: "" }).success).toBe(false);
  });

  it("geçerli durumu ve boş notu kabul eder", () => {
    const parsed = statusChangeSchema.safeParse({ toStatus: "IN_PROGRESS", note: "" });

    expect(parsed.success).toBe(true);
    expect(parsed.success && parsed.data.note).toBeNull();
  });
});
