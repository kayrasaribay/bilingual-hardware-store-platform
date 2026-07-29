import { describe, expect, it } from "vitest";

import { DEFAULT_LOCALE, resolvePreferredLocale } from "@/lib/i18n/locales";
import { publicPathFor } from "@/lib/routes";
import { absoluteUrl, mediaUrl, plainText } from "@/server/seo/metadata";
import { buildBreadcrumb, buildProduct } from "@/server/seo/structured-data";
import { redact } from "@/server/audit/service";

/**
 * SEO yardımcıları, dil tercihi ve işlem kaydı temizliği
 * (şartname 7.1, 24.1, 24.4, 32.1).
 */

describe("dil tercihi", () => {
  it("kayıtlı tercihi kullanır", () => {
    expect(resolvePreferredLocale("en", "tr-TR,tr;q=0.9")).toBe("en");
    expect(resolvePreferredLocale("tr", "en-US")).toBe("tr");
  });

  it("tercih yoksa tarayıcı diline bakar", () => {
    expect(resolvePreferredLocale(null, "en-US,en;q=0.9")).toBe("en");
    expect(resolvePreferredLocale(undefined, "tr-TR,tr;q=0.9")).toBe("tr");
  });

  it("desteklenmeyen dilde varsayılana düşer", () => {
    expect(resolvePreferredLocale(null, "de-DE,de;q=0.9")).toBe(DEFAULT_LOCALE);
    expect(resolvePreferredLocale("de", null)).toBe(DEFAULT_LOCALE);
    expect(resolvePreferredLocale(null, null)).toBe(DEFAULT_LOCALE);
  });

  it("desteklenen dili listenin ortasında da bulur", () => {
    expect(resolvePreferredLocale(null, "de-DE,de;q=0.9,en;q=0.8")).toBe("en");
  });

  it("varsayılan dil Türkçedir", () => {
    expect(DEFAULT_LOCALE).toBe("tr");
  });
});

describe("dahili klasör adresleri", () => {
  it("Türkçe klasör adını herkese açık adrese çevirir", () => {
    expect(publicPathFor("/tr/catalog")).toBe("/tr/urunler");
    expect(publicPathFor("/tr/catalog/tesisat")).toBe("/tr/urunler/tesisat");
    expect(publicPathFor("/tr/catalog/tesisat/pvc-boru")).toBe("/tr/urunler/tesisat/pvc-boru");
    expect(publicPathFor("/tr/brands")).toBe("/tr/markalar");
    expect(publicPathFor("/tr/contact")).toBe("/tr/iletisim");
    expect(publicPathFor("/tr/bulk-purchase")).toBe("/tr/toplu-alim");
  });

  it("İngilizce katalog klasörünü çevirir", () => {
    expect(publicPathFor("/en/catalog")).toBe("/en/products");
  });

  it("zaten herkese açık adreste yönlendirme üretmez", () => {
    expect(publicPathFor("/tr/urunler")).toBeNull();
    expect(publicPathFor("/en/products")).toBeNull();
    // İngilizcede klasör adı ile herkese açık ad aynıdır.
    expect(publicPathFor("/en/brands")).toBeNull();
    expect(publicPathFor("/en/contact")).toBeNull();
    expect(publicPathFor("/en/about")).toBeNull();
  });

  it("tanınmayan adreslerde null döner", () => {
    expect(publicPathFor("/")).toBeNull();
    expect(publicPathFor("/tr")).toBeNull();
    expect(publicPathFor("/admin/products")).toBeNull();
    expect(publicPathFor("/de/catalog")).toBeNull();
    expect(publicPathFor("/tr/bilinmeyen")).toBeNull();
  });
});

describe("metadata yardımcıları", () => {
  it("göreli adresi mutlak adrese çevirir", () => {
    expect(absoluteUrl("/tr/urunler")).toMatch(/^https?:\/\/.+\/tr\/urunler$/);
  });

  it("görsel adresini kimlikten üretir", () => {
    expect(mediaUrl("abc-123")).toMatch(/\/api\/media\/abc-123$/);
    expect(mediaUrl(null)).toBeUndefined();
    expect(mediaUrl(undefined)).toBeUndefined();
  });

  it("metni sadeleştirir", () => {
    expect(plainText("  Örnek   açıklama  ")).toBe("Örnek açıklama");
    expect(plainText("Satır\nsonu")).toBe("Satır sonu");
  });

  it("etiketleri temizler", () => {
    expect(plainText('<script>alert("x")</script>Açıklama')).toBe('alert("x") Açıklama');
    expect(plainText("<b>Kalın</b> metin")).toBe("Kalın metin");
  });

  it("boş değerlerde undefined döner", () => {
    expect(plainText("")).toBeUndefined();
    expect(plainText("   ")).toBeUndefined();
    expect(plainText(null)).toBeUndefined();
    expect(plainText(undefined)).toBeUndefined();
    expect(plainText("<b></b>")).toBeUndefined();
  });

  it("uzun metni kısaltır", () => {
    const long = "a".repeat(400);
    const result = plainText(long, 100);

    expect(result).toHaveLength(100);
    expect(result?.endsWith("…")).toBe(true);
  });
});

describe("yapısal veri", () => {
  const product = buildProduct({
    name: "PVC Boru",
    description: "Dayanıklı boru",
    sku: "PVC-1",
    brandName: "Örnek Marka",
    categoryName: "Tesisat",
    url: "https://ornek.test/tr/urunler/tesisat/pvc-boru",
    imageMediaIds: ["m1", "m2"],
    stockStatus: "IN_STOCK",
  });

  it("ürün şemasını üretir", () => {
    expect(product["@type"]).toBe("Product");
    expect(product.name).toBe("PVC Boru");
    expect(product.sku).toBe("PVC-1");
    expect(product.brand).toEqual({ "@type": "Brand", name: "Örnek Marka" });
    expect(product.image).toHaveLength(2);
  });

  it("ürün şemasına fiyat veya teklif yazmaz", () => {
    // Şartname 3.3 ve 24.4: sistemde fiyat yoktur, uydurulmaz.
    const serialized = JSON.stringify(product).toLowerCase();

    expect(product.offers).toBeUndefined();
    expect(serialized).not.toContain("offer");
    expect(serialized).not.toContain("price");
  });

  it("boş alanları şemaya eklemez", () => {
    const minimal = buildProduct({
      name: "Ürün",
      description: null,
      sku: null,
      brandName: null,
      categoryName: null,
      url: "https://ornek.test/tr",
      imageMediaIds: [],
      stockStatus: "IN_STOCK",
    });

    expect(minimal.sku).toBeUndefined();
    expect(minimal.brand).toBeUndefined();
    expect(minimal.image).toBeUndefined();
    expect(minimal.description).toBeUndefined();
  });

  it("ekmek kırıntısı şemasını sırayla üretir", () => {
    const breadcrumb = buildBreadcrumb([
      { name: "Ana Sayfa", path: "/tr" },
      { name: "Ürünler", path: "/tr/urunler" },
    ]);

    expect(breadcrumb["@type"]).toBe("BreadcrumbList");

    const items = breadcrumb.itemListElement as { position: number; name: string }[];

    expect(items).toHaveLength(2);
    expect(items[0]?.position).toBe(1);
    expect(items[1]?.name).toBe("Ürünler");
  });
});

describe("işlem kaydı temizliği", () => {
  it("hassas alanları gizler", () => {
    const result = redact({
      username: "yonetici",
      password: "gizli",
      passwordHash: "$argon2id$...",
      tokenHash: "abc",
      apiKey: "k",
      secretKey: "s",
    }) as Record<string, unknown>;

    expect(result.username).toBe("yonetici");
    expect(result.password).toBe("[gizlendi]");
    expect(result.passwordHash).toBe("[gizlendi]");
    expect(result.tokenHash).toBe("[gizlendi]");
    expect(result.apiKey).toBe("[gizlendi]");
    expect(result.secretKey).toBe("[gizlendi]");
  });

  it("dosya içeriğini kaydetmez", () => {
    const result = redact({ rawData: "…", fileContent: "…", buffer: "…" }) as Record<
      string,
      unknown
    >;

    expect(Object.values(result)).toEqual(["[gizlendi]", "[gizlendi]", "[gizlendi]"]);
  });

  it("iç içe nesnelerde de gizler", () => {
    const result = redact({ user: { name: "Ayşe", password: "gizli" } }) as Record<
      string,
      Record<string, unknown>
    >;

    expect(result.user?.name).toBe("Ayşe");
    expect(result.user?.password).toBe("[gizlendi]");
  });

  it("uzun metni kısaltır ve uzun listeyi sınırlar", () => {
    expect(String(redact("a".repeat(1000)))).toHaveLength(501);
    expect(redact(Array.from({ length: 50 }, (_, index) => index)) as unknown[]).toHaveLength(20);
  });

  it("temel türleri korur", () => {
    expect(redact("metin")).toBe("metin");
    expect(redact(42)).toBe(42);
    expect(redact(true)).toBe(true);
    expect(redact(new Date("2026-01-01T00:00:00Z"))).toBe("2026-01-01T00:00:00.000Z");
  });
});
