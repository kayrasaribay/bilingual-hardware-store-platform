import { describe, expect, it } from "vitest";

import { parseQuantity, allowsDecimal, quantityStep } from "@/lib/quantity";
import { parseWhatsappSettings, whatsappSettingsSchema } from "@/server/settings/whatsapp-schemas";
import {
  buildProductMessage,
  buildWhatsappUrl,
  DEFAULT_PRODUCT_TEMPLATE_EN,
  DEFAULT_PRODUCT_TEMPLATE_TR,
  findMissingRequiredVariables,
  findUnknownVariables,
  normalizeWhatsappNumber,
  renderTemplate,
} from "@/lib/whatsapp";

/** WhatsApp talep akışı (şartname 11.6, 12, 39.1). */

const LABELS_TR = { productUrl: "Ürün:", sku: "Ürün kodu:" };
const LABELS_EN = { productUrl: "Product:", sku: "Product code:" };

describe("telefon numarası normalizasyonu", () => {
  it("artı, boşluk, parantez ve tireyi temizler", () => {
    const result = normalizeWhatsappNumber("+90 (532) 123-45-67");

    expect(result).toEqual({ valid: true, digits: "905321234567" });
  });

  it("yalnızca rakamdan oluşan uluslararası numarayı kabul eder", () => {
    expect(normalizeWhatsappNumber("905321234567")).toEqual({
      valid: true,
      digits: "905321234567",
    });
  });

  it("boş numarayı reddeder", () => {
    expect(normalizeWhatsappNumber("")).toEqual({ valid: false, reason: "empty" });
    expect(normalizeWhatsappNumber("   ")).toEqual({ valid: false, reason: "empty" });
  });

  it("rakam içermeyen değeri reddeder", () => {
    expect(normalizeWhatsappNumber("+-() ")).toEqual({ valid: false, reason: "empty" });
  });

  it("ülke kodu olmadan 0 ile başlayan yerel numarayı reddeder", () => {
    // Ülke kodu tahmin edilmez; yanlış numara üretmektense bağlantı üretilmez.
    expect(normalizeWhatsappNumber("0532 123 45 67")).toEqual({
      valid: false,
      reason: "local-format",
    });
  });

  it("çok kısa ve çok uzun numarayı reddeder", () => {
    expect(normalizeWhatsappNumber("+90123")).toEqual({ valid: false, reason: "too-short" });
    expect(normalizeWhatsappNumber(`+${"9".repeat(16)}`)).toEqual({
      valid: false,
      reason: "too-long",
    });
  });

  it("başında + olan 0'lı numarayı kabul eder", () => {
    expect(normalizeWhatsappNumber("+0090 532 123 45 67").valid).toBe(true);
  });
});

describe("WhatsApp bağlantısı", () => {
  it("mesajsız sade bağlantı üretir", () => {
    expect(buildWhatsappUrl("+90 532 123 45 67")).toBe("https://wa.me/905321234567");
  });

  it("mesajı URL parametresi olarak kodlar", () => {
    const url = buildWhatsappUrl("+905321234567", "Merhaba & hoş geldiniz");

    expect(url).toBe("https://wa.me/905321234567?text=Merhaba%20%26%20ho%C5%9F%20geldiniz");
  });

  it("Türkçe karakterleri ve satır sonlarını güvenli biçimde kodlar", () => {
    const url = buildWhatsappUrl("+905321234567", "İç Cephe\nÜrün: https://ornek.test/tr");

    expect(url).toContain("%0A");
    expect(url).not.toContain(" ");
    expect(url).not.toContain("\n");
  });

  it("geçersiz numarada bağlantı üretmez", () => {
    expect(buildWhatsappUrl("", "Merhaba")).toBeNull();
    expect(buildWhatsappUrl("0532 123 45 67", "Merhaba")).toBeNull();
  });
});

describe("şablon değişkenleri", () => {
  it("bilinmeyen değişkeni bildirir", () => {
    expect(findUnknownVariables("Merhaba {{product_name}} {{price}}")).toEqual(["price"]);
  });

  it("bilinen değişkenlerde uyarı üretmez", () => {
    expect(findUnknownVariables(DEFAULT_PRODUCT_TEMPLATE_TR)).toEqual([]);
    expect(findUnknownVariables(DEFAULT_PRODUCT_TEMPLATE_EN)).toEqual([]);
  });

  it("eksik zorunlu değişkeni bildirir", () => {
    expect(findMissingRequiredVariables("Merhaba {{product_name}}")).toEqual(["quantity"]);
    expect(findMissingRequiredVariables(DEFAULT_PRODUCT_TEMPLATE_TR)).toEqual([]);
  });

  it("bilinmeyen değişkeni mesajda ham bırakmaz", () => {
    const result = renderTemplate("A {{price}} B", {
      product_name: "",
      quantity: "",
      unit: "",
      product_url: "",
      sku: "",
    });

    expect(result).not.toContain("{{");
    expect(result).toBe("A B");
  });
});

describe("ürün mesajı", () => {
  const base = {
    productName: "PVC Atık Su Borusu",
    quantity: "10",
    unit: "adet",
    sku: "PVC-50-3M",
    productUrl: "https://ornek.test/tr/urunler/tesisat/pvc-atik-su-borusu",
    includeProductUrl: true,
    includeSku: true,
    labels: LABELS_TR,
  };

  it("şartname 12.3'teki Türkçe mesajı üretir", () => {
    const message = buildProductMessage({ ...base, template: DEFAULT_PRODUCT_TEMPLATE_TR });

    expect(message).toContain("PVC Atık Su Borusu");
    expect(message).toContain("10 adet");
    expect(message).toContain("fiyat ve stok bilgisi almak istiyorum");
    expect(message).toContain("Ürün: https://ornek.test/tr/urunler/tesisat/pvc-atik-su-borusu");
    expect(message).toContain("Ürün kodu: PVC-50-3M");
  });

  it("İngilizce mesajı İngilizce şablon ve etiketlerle üretir", () => {
    const message = buildProductMessage({
      ...base,
      template: DEFAULT_PRODUCT_TEMPLATE_EN,
      productName: "PVC Waste Pipe",
      unit: "pieces",
      productUrl: "https://ornek.test/en/products/plumbing/pvc-waste-pipe",
      labels: LABELS_EN,
    });

    expect(message).toContain("Hello");
    expect(message).toContain("PVC Waste Pipe");
    expect(message).toContain("10 pieces");
    expect(message).toContain("Product: https://ornek.test/en/products/plumbing/pvc-waste-pipe");
    expect(message).toContain("Product code: PVC-50-3M");
    expect(message).not.toContain("Merhaba");
  });

  it("ayar kapalıysa ürün bağlantısını eklemez", () => {
    const message = buildProductMessage({
      ...base,
      template: DEFAULT_PRODUCT_TEMPLATE_TR,
      includeProductUrl: false,
    });

    expect(message).not.toContain("Ürün:");
    expect(message).not.toContain("https://");
  });

  it("ayar kapalıysa ürün kodunu eklemez", () => {
    const message = buildProductMessage({
      ...base,
      template: DEFAULT_PRODUCT_TEMPLATE_TR,
      includeSku: false,
    });

    expect(message).not.toContain("PVC-50-3M");
  });

  it("ürün kodu yoksa satır eklenmez", () => {
    const message = buildProductMessage({
      ...base,
      template: DEFAULT_PRODUCT_TEMPLATE_TR,
      sku: null,
    });

    expect(message).not.toContain("Ürün kodu:");
  });

  it("şablonda kullanılan değişkenler ayrıca satır olarak tekrarlanmaz", () => {
    const message = buildProductMessage({
      ...base,
      template: "{{product_name}} {{quantity}} {{product_url}} {{sku}}",
    });

    expect(message.split("Ürün kodu:").length).toBe(1);
    expect(message.split("https://").length).toBe(2);
  });

  it("mesajda fiyat bilgisi bulunmaz", () => {
    const message = buildProductMessage({ ...base, template: DEFAULT_PRODUCT_TEMPLATE_TR });

    expect(message).not.toMatch(/₺|TL|fiyat[ıi]:|price:/i);
  });

  it("çok uzun ürün adında da bağlantı üretilebilir", () => {
    const message = buildProductMessage({
      ...base,
      template: DEFAULT_PRODUCT_TEMPLATE_TR,
      productName: "Ü".repeat(400),
    });

    const url = buildWhatsappUrl("+905321234567", message);

    expect(url).not.toBeNull();
    expect(url).toContain("https://wa.me/905321234567?text=");
  });
});

describe("miktar doğrulaması", () => {
  it("varsayılan 1 değerini kabul eder", () => {
    expect(parseQuantity("1", "PIECE")).toEqual({ valid: true, value: 1, text: "1" });
  });

  it("boş değeri reddeder", () => {
    expect(parseQuantity("", "PIECE")).toEqual({ valid: false, reason: "empty" });
  });

  it("sıfır ve negatif değeri reddeder", () => {
    expect(parseQuantity("0", "PIECE")).toEqual({ valid: false, reason: "too-small" });
    expect(parseQuantity("-3", "PIECE")).toEqual({ valid: false, reason: "not-a-number" });
  });

  it("sayı olmayan değeri reddeder", () => {
    expect(parseQuantity("abc", "PIECE")).toEqual({ valid: false, reason: "not-a-number" });
    expect(parseQuantity("1e5", "PIECE")).toEqual({ valid: false, reason: "not-a-number" });
  });

  it("adet biriminde ondalıklı değeri reddeder", () => {
    expect(parseQuantity("1.5", "PIECE")).toEqual({ valid: false, reason: "not-integer" });
  });

  it("metre, kilogram ve litrede ondalıklı değere izin verir", () => {
    expect(parseQuantity("2.5", "METER")).toEqual({ valid: true, value: 2.5, text: "2.5" });
    expect(parseQuantity("0.5", "KILOGRAM").valid).toBe(true);
    expect(parseQuantity("1.25", "LITER").valid).toBe(true);
  });

  it("virgüllü ondalık ayırıcıyı normalize eder", () => {
    expect(parseQuantity("2,5", "METER")).toEqual({ valid: true, value: 2.5, text: "2.5" });
  });

  it("birim kurallarını bildirir", () => {
    expect(allowsDecimal("METER")).toBe(true);
    expect(allowsDecimal("PIECE")).toBe(false);
    expect(quantityStep("METER")).toBe(0.5);
    expect(quantityStep("BOX")).toBe(1);
  });
});

describe("WhatsApp ayarları şeması", () => {
  const settings = {
    productMessageTemplateTr: DEFAULT_PRODUCT_TEMPLATE_TR,
    productMessageTemplateEn: "Hello {{product_name}} {{quantity}}",
    includeProductUrl: true,
    includeSku: false,
  };

  it("geçerli şablonları kabul eder", () => {
    expect(whatsappSettingsSchema.safeParse(settings).success).toBe(true);
  });

  it("bilinmeyen değişkeni reddeder", () => {
    const result = whatsappSettingsSchema.safeParse({
      ...settings,
      productMessageTemplateTr: "Merhaba {{price}} {{product_name}} {{quantity}}",
    });

    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toContain("{{price}}");
  });

  it("eksik zorunlu değişkeni reddeder", () => {
    const result = whatsappSettingsSchema.safeParse({
      ...settings,
      productMessageTemplateEn: "Hello {{product_name}}",
    });

    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toContain("{{quantity}}");
  });

  it("bozuk kayıtta şartnamedeki varsayılanlara döner", () => {
    const parsed = parseWhatsappSettings({ bozuk: true });

    expect(parsed.productMessageTemplateTr).toBe(DEFAULT_PRODUCT_TEMPLATE_TR);
    expect(parsed.includeProductUrl).toBe(true);
  });

  it("kaydedilmiş ayarları okur", () => {
    expect(parseWhatsappSettings(settings).includeSku).toBe(false);
  });
});
