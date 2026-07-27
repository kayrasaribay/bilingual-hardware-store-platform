import { describe, expect, it } from "vitest";

import {
  companySettingsSchema,
  contactSettingsSchema,
  seoSettingsSchema,
  serviceAreaSettingsSchema,
  socialLinksSchema,
  themeSettingsSchema,
} from "@/server/settings/schemas";

const validContact = {
  phone: "+90 000 000 00 00",
  secondaryPhone: "",
  whatsappNumber: "+90 000 000 00 01",
  email: "bilgi@ornek.test",
  notificationEmails: ["bildirim@ornek.test"],
  address: "Örnek Mahallesi 1",
  mapEmbedUrl: "",
  mapPlaceUrl: "https://maps.example.com/yer",
  latitude: 36.6213,
  longitude: 29.1164,
};

const validTheme = {
  primaryColor: "#0f766e",
  secondaryColor: "#1c1917",
  logoVariant: "DARK" as const,
  logoMediaId: null,
  faviconMediaId: null,
  defaultProductImageMediaId: null,
};

const validSeo = {
  defaultSeoTitleTr: "Yapı Market",
  defaultSeoTitleEn: "Hardware Store",
  defaultSeoDescriptionTr: "Açıklama",
  defaultSeoDescriptionEn: "Description",
  businessType: "HardwareStore" as const,
  siteVerificationCodes: { google: "", bing: "", yandex: "" },
  socialShareImageMediaId: null,
};

describe("firma bilgileri şeması", () => {
  it("geçerli veriyi kabul eder", () => {
    const result = companySettingsSchema.safeParse({
      companyName: "Örnek Market",
      companyShortName: "Örnek",
      taxInfo: "Örnek VD - 1234567890",
      shortDescriptionTr: "TR",
      shortDescriptionEn: "EN",
    });

    expect(result.success).toBe(true);
  });

  it("firma adı boşsa reddeder", () => {
    const result = companySettingsSchema.safeParse({
      companyName: "   ",
      companyShortName: "",
      taxInfo: "",
      shortDescriptionTr: "",
      shortDescriptionEn: "",
    });

    expect(result.success).toBe(false);
  });

  it("boş vergi bilgisini null'a dönüştürür", () => {
    const parsed = companySettingsSchema.parse({
      companyName: "Örnek Market",
      companyShortName: "",
      taxInfo: "",
      shortDescriptionTr: "",
      shortDescriptionEn: "",
    });

    expect(parsed.taxInfo).toBeNull();
  });
});

describe("iletişim şeması", () => {
  it("geçerli veriyi kabul eder", () => {
    expect(contactSettingsSchema.safeParse(validContact).success).toBe(true);
  });

  it("geçersiz e-posta adresini reddeder", () => {
    expect(contactSettingsSchema.safeParse({ ...validContact, email: "abc" }).success).toBe(false);
  });

  it("bildirim adreslerinden biri geçersizse reddeder", () => {
    const result = contactSettingsSchema.safeParse({
      ...validContact,
      notificationEmails: ["gecerli@ornek.test", "gecersiz"],
    });

    expect(result.success).toBe(false);
  });

  it("javascript: protokollü bağlantıyı reddeder", () => {
    const result = contactSettingsSchema.safeParse({
      ...validContact,
      mapPlaceUrl: "javascript:alert(1)",
    });

    expect(result.success).toBe(false);
  });

  it("harf içeren telefon numarasını reddeder", () => {
    expect(contactSettingsSchema.safeParse({ ...validContact, phone: "beş yüz" }).success).toBe(
      false,
    );
  });

  it("aralık dışındaki enlemi reddeder", () => {
    expect(contactSettingsSchema.safeParse({ ...validContact, latitude: 120 }).success).toBe(false);
  });

  it("boş ikinci telefonu null'a dönüştürür", () => {
    expect(contactSettingsSchema.parse(validContact).secondaryPhone).toBeNull();
  });
});

describe("hizmet bölgesi şeması", () => {
  it("geçerli veriyi kabul eder", () => {
    const result = serviceAreaSettingsSchema.safeParse({
      primaryLocation: "Örnek İlçe",
      serviceAreas: ["Komşu İlçe", "Diğer İlçe"],
      serviceAreaDescriptionTr: "TR açıklama",
      serviceAreaDescriptionEn: "EN description",
    });

    expect(result.success).toBe(true);
  });

  it("otuzdan fazla hizmet bölgesini reddeder", () => {
    const result = serviceAreaSettingsSchema.safeParse({
      primaryLocation: "Örnek",
      serviceAreas: Array.from({ length: 31 }, (_, i) => `Bölge ${i}`),
      serviceAreaDescriptionTr: "",
      serviceAreaDescriptionEn: "",
    });

    expect(result.success).toBe(false);
  });
});

describe("sosyal medya şeması", () => {
  it("boş bağlantıları null'a dönüştürür", () => {
    const parsed = socialLinksSchema.parse({
      instagram: "",
      facebook: "",
      youtube: "",
      linkedin: "",
      other: [],
    });

    expect(parsed.instagram).toBeNull();
  });

  it("geçersiz bağlantıyı reddeder", () => {
    const result = socialLinksSchema.safeParse({
      instagram: "instagram.com/ornek",
      facebook: "",
      youtube: "",
      linkedin: "",
      other: [],
    });

    expect(result.success).toBe(false);
  });

  it("ek bağlantıda ad zorunludur", () => {
    const result = socialLinksSchema.safeParse({
      instagram: "",
      facebook: "",
      youtube: "",
      linkedin: "",
      other: [{ label: "", url: "https://ornek.test" }],
    });

    expect(result.success).toBe(false);
  });
});

describe("tema şeması", () => {
  it("geçerli renkleri kabul eder", () => {
    expect(themeSettingsSchema.safeParse(validTheme).success).toBe(true);
  });

  it("hex olmayan rengi reddeder", () => {
    expect(themeSettingsSchema.safeParse({ ...validTheme, primaryColor: "kırmızı" }).success).toBe(
      false,
    );
  });

  it("geçersiz logo türünü reddeder", () => {
    expect(themeSettingsSchema.safeParse({ ...validTheme, logoVariant: "ORTA" }).success).toBe(
      false,
    );
  });

  it("uuid olmayan medya kimliğini reddeder", () => {
    expect(themeSettingsSchema.safeParse({ ...validTheme, logoMediaId: "abc" }).success).toBe(
      false,
    );
  });
});

describe("SEO şeması", () => {
  it("geçerli veriyi kabul eder", () => {
    expect(seoSettingsSchema.safeParse(validSeo).success).toBe(true);
  });

  it("bilinmeyen işletme türünü reddeder", () => {
    expect(seoSettingsSchema.safeParse({ ...validSeo, businessType: "KahveDukkani" }).success).toBe(
      false,
    );
  });

  it("boş işletme türünü null'a dönüştürür", () => {
    expect(seoSettingsSchema.parse({ ...validSeo, businessType: "" }).businessType).toBeNull();
  });

  it("çok uzun SEO başlığını reddeder", () => {
    const result = seoSettingsSchema.safeParse({ ...validSeo, defaultSeoTitleTr: "a".repeat(71) });

    expect(result.success).toBe(false);
  });

  it("doğrulama kodlarını okur ve boşları null yapar", () => {
    const parsed = seoSettingsSchema.parse({
      ...validSeo,
      siteVerificationCodes: { google: "abc123", bing: "", yandex: "" },
    });

    expect(parsed.siteVerificationCodes.google).toBe("abc123");
    expect(parsed.siteVerificationCodes.bing).toBeNull();
  });
});
