import { describe, expect, it } from "vitest";

import { productSchema, publishBlockers } from "@/server/products/schemas";

/** Ürün doğrulama şeması (şartname 11, 18.4, 30.2). */

const CATEGORY_ID = "11111111-1111-4111-8111-111111111111";
const MEDIA_ID = "22222222-2222-4222-8222-222222222222";
const OTHER_MEDIA_ID = "33333333-3333-4333-8333-333333333333";

function input(overrides: Record<string, unknown> = {}) {
  return {
    nameTr: "PVC Boru",
    nameEn: "PVC Pipe",
    slugTr: "",
    slugEn: "",
    categoryId: CATEGORY_ID,
    brandId: "",
    sku: "",
    externalId: "",
    stockStatus: "IN_STOCK",
    salesUnit: "PIECE",
    customUnitTr: "",
    customUnitEn: "",
    shortDescriptionTr: "Kısa açıklama",
    shortDescriptionEn: "Short description",
    descriptionTr: "",
    descriptionEn: "",
    usageAreasTr: [],
    usageAreasEn: [],
    seoTitleTr: "",
    seoTitleEn: "",
    seoDescriptionTr: "",
    seoDescriptionEn: "",
    images: [],
    specifications: [],
    isFeatured: false,
    isActive: true,
    publicationStatus: "DRAFT",
    sortOrder: 0,
    ...overrides,
  };
}

function paths(result: { error?: { issues: { path: unknown[] }[] } }) {
  return result.error?.issues.map((issue) => issue.path.join(".")) ?? [];
}

describe("ürün şeması", () => {
  it("slug alanlarını dile ait addan üretir", () => {
    const result = productSchema.safeParse(input());

    expect(result.success).toBe(true);
    expect(result.data?.slugTr).toBe("pvc-boru");
    expect(result.data?.slugEn).toBe("pvc-pipe");
  });

  it("Türkçe karakterli adı doğru sadeleştirir", () => {
    const result = productSchema.safeParse(input({ nameTr: "Işıklı Çekiç Ünitesi" }));

    expect(result.data?.slugTr).toBe("isikli-cekic-unitesi");
  });

  it("her iki dilde ad ister", () => {
    const result = productSchema.safeParse(input({ nameEn: "   " }));

    expect(result.success).toBe(false);
    expect(paths(result)).toContain("nameEn");
  });

  it("kategori seçilmeden kabul etmez", () => {
    const result = productSchema.safeParse(input({ categoryId: "" }));

    expect(result.success).toBe(false);
    expect(paths(result)).toContain("categoryId");
  });

  it("bilinmeyen stok durumunu reddeder", () => {
    const result = productSchema.safeParse(input({ stockStatus: "COK_VAR" }));

    expect(result.success).toBe(false);
    expect(paths(result)).toContain("stockStatus");
  });

  it("bilinmeyen satış birimini reddeder", () => {
    const result = productSchema.safeParse(input({ salesUnit: "DUZINE" }));

    expect(result.success).toBe(false);
    expect(paths(result)).toContain("salesUnit");
  });

  it("Diğer biriminde özel birim adlarını zorunlu tutar", () => {
    const result = productSchema.safeParse(input({ salesUnit: "OTHER" }));

    expect(result.success).toBe(false);
    expect(paths(result)).toContain("customUnitTr");
    expect(paths(result)).toContain("customUnitEn");
  });

  it("Diğer biriminde özel adlar verilirse kabul eder", () => {
    const result = productSchema.safeParse(
      input({ salesUnit: "OTHER", customUnitTr: "Palet", customUnitEn: "Pallet" }),
    );

    expect(result.success).toBe(true);
    expect(result.data?.customUnitTr).toBe("Palet");
  });

  it("boş ürün kodunu null'a çevirir", () => {
    expect(productSchema.safeParse(input()).data?.sku).toBeNull();
  });

  it("negatif sıralama değerini reddeder", () => {
    const result = productSchema.safeParse(input({ sortOrder: -3 }));

    expect(result.success).toBe(false);
    expect(paths(result)).toContain("sortOrder");
  });

  it("kullanım alanlarını liste olarak alır", () => {
    const result = productSchema.safeParse(input({ usageAreasTr: ["İç mekan", "Dış mekan"] }));

    expect(result.data?.usageAreasTr).toEqual(["İç mekan", "Dış mekan"]);
  });
});

describe("ürün görselleri", () => {
  it("aynı görselin iki kez eklenmesini engeller", () => {
    const result = productSchema.safeParse(
      input({
        images: [
          { mediaAssetId: MEDIA_ID, altTextTr: "", altTextEn: "" },
          { mediaAssetId: MEDIA_ID, altTextTr: "", altTextEn: "" },
        ],
      }),
    );

    expect(result.success).toBe(false);
    expect(paths(result)).toContain("images");
  });

  it("farklı görselleri sırasıyla kabul eder", () => {
    const result = productSchema.safeParse(
      input({
        images: [
          { mediaAssetId: MEDIA_ID, altTextTr: "Ana", altTextEn: "Main" },
          { mediaAssetId: OTHER_MEDIA_ID, altTextTr: "", altTextEn: "" },
        ],
      }),
    );

    expect(result.success).toBe(true);
    expect(result.data?.images[0]?.mediaAssetId).toBe(MEDIA_ID);
  });

  it("geçersiz görsel kimliğini reddeder", () => {
    const result = productSchema.safeParse(
      input({ images: [{ mediaAssetId: "abc", altTextTr: "", altTextEn: "" }] }),
    );

    expect(result.success).toBe(false);
  });
});

describe("teknik özellikler", () => {
  it("tamamen boş satırları atar", () => {
    const result = productSchema.safeParse(
      input({
        specifications: [
          { labelTr: "Çap", labelEn: "Diameter", valueTr: "50 mm", valueEn: "50 mm" },
          { labelTr: "", labelEn: "", valueTr: "", valueEn: "" },
        ],
      }),
    );

    expect(result.success).toBe(true);
    expect(result.data?.specifications).toHaveLength(1);
  });

  it("etiketi olmayan dolu satırı reddeder", () => {
    const result = productSchema.safeParse(
      input({
        specifications: [{ labelTr: "", labelEn: "", valueTr: "50 mm", valueEn: "50 mm" }],
      }),
    );

    expect(result.success).toBe(false);
    expect(paths(result)).toContain("specifications.0.labelTr");
  });

  it("aynı özellik adının tekrarını engeller", () => {
    const result = productSchema.safeParse(
      input({
        specifications: [
          { labelTr: "Çap", labelEn: "Diameter", valueTr: "50 mm", valueEn: "50 mm" },
          { labelTr: "çap", labelEn: "Diameter", valueTr: "60 mm", valueEn: "60 mm" },
        ],
      }),
    );

    expect(result.success).toBe(false);
    expect(paths(result)).toContain("specifications.1.labelTr");
  });
});

describe("yayınlama doğrulaması", () => {
  it("eksik kısa açıklamaları bildirir", () => {
    const parsed = productSchema.safeParse(
      input({ shortDescriptionTr: "", shortDescriptionEn: "" }),
    );

    expect(parsed.success).toBe(true);
    expect(publishBlockers(parsed.data!)).toEqual([
      "Türkçe kısa açıklama",
      "İngilizce kısa açıklama",
    ]);
  });

  it("tam üründe engel bulmaz", () => {
    const parsed = productSchema.safeParse(input());

    expect(publishBlockers(parsed.data!)).toEqual([]);
  });
});
