import { describe, expect, it } from "vitest";

import { IMPORT_COLUMNS, mapHeaders, normalizeHeader } from "@/server/import/columns";
import {
  normalizedProductKey,
  parseBoolean,
  parseInlineSpecifications,
  parseList,
  parseRow,
  toRawRow,
  type RawRow,
} from "@/server/import/rows";
import { parseCsv, toCsv } from "@/server/import/spreadsheet";

/**
 * İçe aktarma dosya çözümlemesi ve satır doğrulaması (şartname 21.4, 21.7).
 * Veritabanı gerektirmeyen kurallar burada test edilir.
 */

function row(overrides: Partial<RawRow> = {}): RawRow {
  return {
    external_id: "URN-1",
    sku: "PVC-1",
    name_tr: "PVC Boru",
    name_en: "PVC Pipe",
    category_tr: "Tesisat",
    category_en: "Plumbing",
    subcategory_tr: "",
    subcategory_en: "",
    brand: "Örnek Marka",
    short_description_tr: "Kısa açıklama",
    short_description_en: "Short description",
    description_tr: "",
    description_en: "",
    stock_status: "IN_STOCK",
    sales_unit: "PIECE",
    custom_unit_tr: "",
    custom_unit_en: "",
    featured: "",
    active: "",
    usage_areas_tr: "",
    usage_areas_en: "",
    technical_specs: "",
    image_filenames: "",
    ...overrides,
  };
}

describe("başlık eşleştirme", () => {
  it("şartname 21.4'teki sütunları tanır", () => {
    const headers = IMPORT_COLUMNS.map((column) => column.key);
    const mapping = mapHeaders(headers);

    expect(mapping.missingRequired).toEqual([]);
    expect(Object.keys(mapping.columns)).toHaveLength(headers.length);
    expect(mapping.ignored).toEqual([]);
  });

  it("büyük harf, boşluk ve ayırıcı farklarını yok sayar", () => {
    const mapping = mapHeaders([
      " Name TR ",
      "NAME_EN",
      "category-tr",
      "Short Description TR",
      "short description en",
      "Stock Status",
      "SALES UNIT",
    ]);

    expect(mapping.missingRequired).toEqual([]);
    expect(mapping.columns.name_tr).toBe(0);
    expect(mapping.columns.sales_unit).toBe(6);
  });

  it("Türkçe takma adları kabul eder", () => {
    const mapping = mapHeaders([
      "Ürün Adı TR",
      "Ürün Adı EN",
      "Kategori",
      "Kısa Açıklama TR",
      "Kısa Açıklama EN",
      "Stok Durumu",
      "Satış Birimi",
      "Marka",
    ]);

    expect(mapping.missingRequired).toEqual([]);
    expect(mapping.columns.brand).toBe(7);
  });

  it("eksik zorunlu sütunları bildirir", () => {
    const mapping = mapHeaders(["name_tr", "sku"]);

    expect(mapping.missingRequired).toContain("name_en");
    expect(mapping.missingRequired).toContain("stock_status");
    expect(mapping.missingRequired).not.toContain("name_tr");
  });

  it("tanınmayan başlıkları yok sayar ve listeler", () => {
    const mapping = mapHeaders(["name_tr", "fiyat", "stok_adedi"]);

    expect(mapping.ignored).toEqual(["fiyat", "stok_adedi"]);
    expect(mapping.columns.fiyat).toBeUndefined();
  });

  it("aynı sütun iki kez varsa ilkini kullanır", () => {
    const mapping = mapHeaders(["sku", "sku"]);

    expect(mapping.columns.sku).toBe(0);
    expect(mapping.ignored).toEqual(["sku"]);
  });

  it("Türkçe karakterleri sadeleştirir", () => {
    expect(normalizeHeader("Ürün Kodu")).toBe("urun_kodu");
    expect(normalizeHeader("KISA_AÇIKLAMA-TR")).toBe("kisa_aciklama_tr");
  });
});

describe("CSV çözümleme", () => {
  it("virgüllü dosyayı okur", () => {
    expect(parseCsv("a,b\n1,2")).toEqual([
      ["a", "b"],
      ["1", "2"],
    ]);
  });

  it("noktalı virgüllü dosyayı okur", () => {
    expect(parseCsv("a;b\n1;2")).toEqual([
      ["a", "b"],
      ["1", "2"],
    ]);
  });

  it("tırnak içindeki ayırıcıyı ve satır sonunu korur", () => {
    expect(parseCsv('ad,aciklama\n"Boru","100 mm, beyaz"')).toEqual([
      ["ad", "aciklama"],
      ["Boru", "100 mm, beyaz"],
    ]);
    expect(parseCsv('a\n"iki\nsatir"')).toEqual([["a"], ["iki\nsatir"]]);
  });

  it("çift tırnağı tek tırnağa çevirir", () => {
    expect(parseCsv('a\n"3"" boru"')).toEqual([["a"], ['3" boru']]);
  });

  it("BOM ve Windows satır sonlarını temizler", () => {
    expect(parseCsv("﻿a,b\r\n1,2\r\n")).toEqual([
      ["a", "b"],
      ["1", "2"],
    ]);
  });

  it("tamamen boş satırları atar", () => {
    expect(parseCsv("a,b\n\n1,2\n,,\n")).toEqual([
      ["a", "b"],
      ["1", "2"],
    ]);
  });

  it("kendi ürettiği CSV'yi geri okuyabilir", () => {
    const rows = [
      ["ad", "aciklama"],
      ['Ay"şe', "100 mm, beyaz"],
    ];

    expect(parseCsv(toCsv(rows))).toEqual(rows);
  });
});

describe("değer çözümleme", () => {
  it("boolean değerleri tanır", () => {
    for (const value of ["true", "1", "evet", "Yes", "X"]) {
      expect(parseBoolean(value, false)).toEqual({ ok: true, value: true });
    }

    for (const value of ["false", "0", "hayır", "No"]) {
      expect(parseBoolean(value, true)).toEqual({ ok: true, value: false });
    }
  });

  it("boş boolean değerinde varsayılana düşer", () => {
    expect(parseBoolean("", true)).toEqual({ ok: true, value: true });
    expect(parseBoolean("  ", false)).toEqual({ ok: true, value: false });
  });

  it("tanınmayan boolean değerini reddeder", () => {
    expect(parseBoolean("belki", false).ok).toBe(false);
  });

  it("boru ile ayrılmış listeyi okur", () => {
    expect(parseList("a| b |c")).toEqual(["a", "b", "c"]);
    expect(parseList("")).toEqual([]);
    expect(parseList("||")).toEqual([]);
  });

  it("satır içi teknik özellikleri okur", () => {
    expect(parseInlineSpecifications("Çap=100 mm|Uzunluk=3 m")).toEqual([
      { labelTr: "Çap", labelEn: "Çap", valueTr: "100 mm", valueEn: "100 mm" },
      { labelTr: "Uzunluk", labelEn: "Uzunluk", valueTr: "3 m", valueEn: "3 m" },
    ]);
  });

  it("biçimsiz teknik özellikleri atlar", () => {
    expect(parseInlineSpecifications("Çap|=değer|")).toEqual([]);
  });
});

describe("satır doğrulama", () => {
  it("geçerli satırı kabul eder", () => {
    const outcome = parseRow(row());

    expect(outcome.ok).toBe(true);

    if (!outcome.ok) {
      return;
    }

    expect(outcome.value.nameTr).toBe("PVC Boru");
    expect(outcome.value.stockStatus).toBe("IN_STOCK");
    expect(outcome.value.salesUnit).toBe("PIECE");
    // Varsayılanlar: aktif, öne çıkarılmamış.
    expect(outcome.value.isActive).toBe(true);
    expect(outcome.value.isFeatured).toBe(false);
  });

  it("zorunlu değer boşsa reddeder", () => {
    const outcome = parseRow(row({ name_tr: "", category_tr: "" }));

    expect(outcome.ok).toBe(false);
    expect(outcome.ok === false && outcome.errors.join(" ")).toContain("Türkçe ürün adı");
    expect(outcome.ok === false && outcome.errors.join(" ")).toContain("Kategori");
  });

  it("İngilizce zorunlu içerik eksikse reddeder", () => {
    const outcome = parseRow(row({ name_en: "", short_description_en: "" }));

    expect(outcome.ok).toBe(false);
    expect(outcome.ok === false && outcome.errors.join(" ")).toContain("İngilizce ürün adı");
    expect(outcome.ok === false && outcome.errors.join(" ")).toContain("İngilizce kısa açıklama");
  });

  it("bilinmeyen stok durumunu reddeder", () => {
    const outcome = parseRow(row({ stock_status: "STOKTA" }));

    expect(outcome.ok).toBe(false);
    expect(outcome.ok === false && outcome.errors.join(" ")).toContain("Bilinmeyen stok durumu");
  });

  it("bilinmeyen satış birimini reddeder", () => {
    const outcome = parseRow(row({ sales_unit: "ADET" }));

    expect(outcome.ok).toBe(false);
    expect(outcome.ok === false && outcome.errors.join(" ")).toContain("Bilinmeyen satış birimi");
  });

  it("stok durumunu ve birimi küçük harfle de kabul eder", () => {
    const outcome = parseRow(row({ stock_status: "in_stock", sales_unit: "meter" }));

    expect(outcome.ok).toBe(true);
    expect(outcome.ok && outcome.value.stockStatus).toBe("IN_STOCK");
  });

  it("OTHER biriminde özel birim adlarını zorunlu tutar", () => {
    const missing = parseRow(row({ sales_unit: "OTHER" }));

    expect(missing.ok).toBe(false);
    expect(missing.ok === false && missing.errors.join(" ")).toContain("Türkçe birim adı");

    const complete = parseRow(
      row({ sales_unit: "OTHER", custom_unit_tr: "Çuval", custom_unit_en: "Sack" }),
    );

    expect(complete.ok).toBe(true);
  });

  it("geçersiz boolean değerini reddeder", () => {
    const outcome = parseRow(row({ active: "belki" }));

    expect(outcome.ok).toBe(false);
    expect(outcome.ok === false && outcome.errors.join(" ")).toContain('Geçersiz "active"');
  });

  it("alt kategori yalnızca İngilizce verilmişse reddeder", () => {
    const outcome = parseRow(row({ subcategory_en: "Waste Pipes" }));

    expect(outcome.ok).toBe(false);
  });

  it("görsel adları için uyarı üretir ama satırı reddetmez", () => {
    const outcome = parseRow(row({ image_filenames: "a.jpg|b.jpg" }));

    expect(outcome.ok).toBe(true);
    expect(outcome.warnings.join(" ")).toContain("görsel");
  });

  it("okunamayan teknik özellik biçiminde uyarır", () => {
    const outcome = parseRow(row({ technical_specs: "sadece metin" }));

    expect(outcome.ok).toBe(true);
    expect(outcome.warnings.join(" ")).toContain("Teknik özellikler okunamadı");
  });

  it("boş dış kimlik ve ürün kodunu null yapar", () => {
    const outcome = parseRow(row({ external_id: "", sku: "  " }));

    expect(outcome.ok && outcome.value.externalId).toBeNull();
    expect(outcome.ok && outcome.value.sku).toBeNull();
  });
});

describe("satır dönüştürme", () => {
  it("sütun sırasına göre değerleri alır", () => {
    const mapping = mapHeaders(["sku", "bilinmeyen", "name_tr"]);
    const raw = toRawRow(["ABC", "yok sayilir", "Boru"], mapping.columns);

    expect(raw.sku).toBe("ABC");
    expect(raw.name_tr).toBe("Boru");
    // Dosyada olmayan sütunlar boş gelir.
    expect(raw.brand).toBe("");
  });

  it("eksik hücreleri boş kabul eder", () => {
    const mapping = mapHeaders(["sku", "name_tr"]);
    const raw = toRawRow(["ABC"], mapping.columns);

    expect(raw.name_tr).toBe("");
  });
});

describe("tekrar kayıt anahtarı", () => {
  it("büyük/küçük harf ve fazla boşluğu yok sayar", () => {
    expect(normalizedProductKey("  PVC   Boru ", "Örnek", "Tesisat")).toBe(
      normalizedProductKey("pvc boru", "örnek", "tesisat"),
    );
  });

  it("farklı marka farklı anahtar üretir", () => {
    expect(normalizedProductKey("PVC Boru", "A", "Tesisat")).not.toBe(
      normalizedProductKey("PVC Boru", "B", "Tesisat"),
    );
  });
});
