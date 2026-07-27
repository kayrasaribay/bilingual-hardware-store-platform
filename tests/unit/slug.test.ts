import { describe, expect, it } from "vitest";

import { slugify } from "@/lib/slug";

/** Slug üretimi (şartname 20.4, 39.1). */
describe("slugify", () => {
  it("Türkçe karakterleri ASCII karşılığına çevirir", () => {
    expect(slugify("Şantiye Ürünleri")).toBe("santiye-urunleri");
    expect(slugify("İnşaat Çimentosu")).toBe("insaat-cimentosu");
    expect(slugify("Işık Bandı")).toBe("isik-bandi");
  });

  it("boşluk ve noktalama işaretlerini tek tireye indirger", () => {
    expect(slugify("PVC   Atık Su / Borusu")).toBe("pvc-atik-su-borusu");
    expect(slugify("50 mm — boru (beyaz)")).toBe("50-mm-boru-beyaz");
  });

  it("baştaki ve sondaki tireleri temizler", () => {
    expect(slugify("  -- Boya --  ")).toBe("boya");
  });

  it("harf içermeyen girdide boş dize döndürür", () => {
    expect(slugify("!!! ???")).toBe("");
    expect(slugify("")).toBe("");
  });

  it("zaten slug olan değeri değiştirmez", () => {
    expect(slugify("pvc-atik-su-borusu")).toBe("pvc-atik-su-borusu");
  });

  it("uzun değerleri kısaltır ve sonunda tire bırakmaz", () => {
    const result = slugify("a".repeat(120));

    expect(result).toHaveLength(80);
    expect(result.endsWith("-")).toBe(false);
  });
});
