import { describe, expect, it } from "vitest";

import { getDictionary } from "@/lib/i18n/dictionaries";
import { DEFAULT_LOCALE, isLocaleCode, otherLocale, toPrismaLocale } from "@/lib/i18n/locales";
import {
  aboutPath,
  brandsPath,
  bulkPurchasePath,
  catalogPath,
  categoryPath,
  contactPath,
  homePath,
  productPath,
} from "@/lib/routes";

/** Adres yapısı ve dil altyapısı (şartname 7.1, 7.2, 20). */

describe("dil kodları", () => {
  it("yalnızca tr ve en kabul edilir", () => {
    expect(isLocaleCode("tr")).toBe(true);
    expect(isLocaleCode("en")).toBe(true);
    expect(isLocaleCode("de")).toBe(false);
    expect(isLocaleCode("TR")).toBe(false);
  });

  it("varsayılan dil Türkçedir", () => {
    expect(DEFAULT_LOCALE).toBe("tr");
  });

  it("veritabanı diline çevirir", () => {
    expect(toPrismaLocale("tr")).toBe("TR");
    expect(toPrismaLocale("en")).toBe("EN");
  });

  it("diğer dili verir", () => {
    expect(otherLocale("tr")).toBe("en");
    expect(otherLocale("en")).toBe("tr");
  });
});

describe("halka açık adresler", () => {
  it("Türkçe segmentleri üretir", () => {
    expect(homePath("tr")).toBe("/tr");
    expect(catalogPath("tr")).toBe("/tr/urunler");
    expect(brandsPath("tr")).toBe("/tr/markalar");
    expect(aboutPath("tr")).toBe("/tr/hakkimizda");
    expect(contactPath("tr")).toBe("/tr/iletisim");
    expect(bulkPurchasePath("tr")).toBe("/tr/toplu-alim");
  });

  it("İngilizce segmentleri üretir", () => {
    expect(homePath("en")).toBe("/en");
    expect(catalogPath("en")).toBe("/en/products");
    expect(brandsPath("en")).toBe("/en/brands");
    expect(aboutPath("en")).toBe("/en/about");
    expect(contactPath("en")).toBe("/en/contact");
    expect(bulkPurchasePath("en")).toBe("/en/bulk-purchase");
  });

  it("şartname 7.2'deki kategori ve ürün adreslerini üretir", () => {
    expect(categoryPath("tr", "tesisat")).toBe("/tr/urunler/tesisat");
    expect(productPath("tr", "tesisat", "pvc-atik-su-borusu")).toBe(
      "/tr/urunler/tesisat/pvc-atik-su-borusu",
    );
    expect(productPath("en", "plumbing", "pvc-waste-pipe")).toBe(
      "/en/products/plumbing/pvc-waste-pipe",
    );
  });

  it("veritabanı dil değerini de kabul eder", () => {
    expect(catalogPath("TR")).toBe("/tr/urunler");
    expect(catalogPath("EN")).toBe("/en/products");
  });
});

describe("çeviri sözlükleri", () => {
  it("iki dil de aynı anahtarlara sahiptir", () => {
    const tr = getDictionary("tr");
    const en = getDictionary("en");

    const keysOf = (value: object): string[] =>
      Object.entries(value).flatMap(([key, item]) =>
        typeof item === "object" && item !== null
          ? Object.keys(item).map((child) => `${key}.${child}`)
          : [key],
      );

    expect(keysOf(en)).toEqual(keysOf(tr));
  });

  it("İngilizce sözlükte Türkçe arayüz metni yoktur", () => {
    const en = getDictionary("en");

    expect(en.nav.products).toBe("Products");
    expect(en.stock.IN_STOCK).toBe("In Stock");
    expect(en.actions.viewDetails).toBe("View Details");
    expect(en.forms.submit).toBe("Send");
    expect(en.forms.consent).toBe("I have read and accept the privacy notice.");
    expect(en.requestType.BULK_OFFER).toBe("Bulk purchase quote");
  });

  it("stok ve birim etiketleri şartnamedeki değerleri karşılar", () => {
    const tr = getDictionary("tr");

    expect(tr.stock.IN_STOCK).toBe("Stokta Var");
    expect(tr.stock.LIMITED_STOCK).toBe("Sınırlı Stok");
    expect(tr.stock.CONTACT_US).toBe("İletişime Geçin");
    expect(tr.stock.OUT_OF_STOCK).toBe("Stokta Yok");
    expect(tr.unit.PIECE).toBe("Adet");
  });
});
