import { describe, expect, it } from "vitest";

import { brandSchema } from "@/server/brands/schemas";
import { categorySchema } from "@/server/categories/schemas";

/** Kategori ve marka doğrulama şemaları (şartname 18.5, 13.2). */

const validCategory = {
  nameTr: "Tesisat",
  nameEn: "Plumbing",
  slugTr: "",
  slugEn: "",
  parentId: "",
  shortDescriptionTr: "",
  shortDescriptionEn: "",
  seoTitleTr: "",
  seoTitleEn: "",
  seoDescriptionTr: "",
  seoDescriptionEn: "",
  imageMediaId: "",
  isActive: true,
  showOnHome: false,
  sortOrder: 0,
};

function firstErrorPath(result: { success: boolean; error?: { issues: { path: unknown[] }[] } }) {
  return result.error?.issues.map((issue) => issue.path.join("."));
}

describe("kategori şeması", () => {
  it("boş slug alanlarını dile ait addan üretir", () => {
    const result = categorySchema.safeParse(validCategory);

    expect(result.success).toBe(true);
    expect(result.data?.slugTr).toBe("tesisat");
    expect(result.data?.slugEn).toBe("plumbing");
  });

  it("elle girilen slug'ı da sadeleştirir", () => {
    const result = categorySchema.safeParse({ ...validCategory, slugTr: "PVC Boru!" });

    expect(result.data?.slugTr).toBe("pvc-boru");
  });

  it("her iki dilde ad ister", () => {
    const result = categorySchema.safeParse({ ...validCategory, nameEn: "  " });

    expect(result.success).toBe(false);
    expect(firstErrorPath(result)).toContain("nameEn");
  });

  it("slug üretilemeyen adı reddeder", () => {
    const result = categorySchema.safeParse({ ...validCategory, nameTr: "!!!", slugTr: "" });

    expect(result.success).toBe(false);
    expect(firstErrorPath(result)).toContain("slugTr");
  });

  it("boş ana kategori seçimini null'a çevirir", () => {
    expect(categorySchema.safeParse(validCategory).data?.parentId).toBeNull();
  });

  it("negatif sıralama değerini reddeder", () => {
    const result = categorySchema.safeParse({ ...validCategory, sortOrder: -1 });

    expect(result.success).toBe(false);
    expect(firstErrorPath(result)).toContain("sortOrder");
  });
});

const validBrand = {
  name: "Örnek Marka",
  slug: "",
  websiteUrl: "",
  descriptionTr: "",
  descriptionEn: "",
  logoMediaId: "",
  isActive: true,
  sortOrder: 0,
};

describe("marka şeması", () => {
  it("boş slug'ı marka adından üretir", () => {
    expect(brandSchema.safeParse(validBrand).data?.slug).toBe("ornek-marka");
  });

  it("boş web sitesi bağlantısını null'a çevirir", () => {
    expect(brandSchema.safeParse(validBrand).data?.websiteUrl).toBeNull();
  });

  it("protokolsüz bağlantıyı reddeder", () => {
    const result = brandSchema.safeParse({ ...validBrand, websiteUrl: "ornek.test" });

    expect(result.success).toBe(false);
    expect(firstErrorPath(result)).toContain("websiteUrl");
  });

  it("marka adını zorunlu tutar", () => {
    const result = brandSchema.safeParse({ ...validBrand, name: "" });

    expect(result.success).toBe(false);
    expect(firstErrorPath(result)).toContain("name");
  });
});
