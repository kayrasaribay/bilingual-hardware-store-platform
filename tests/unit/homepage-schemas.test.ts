import { describe, expect, it } from "vitest";

import { homepageFeaturesSchema, storePhotosSchema } from "@/server/homepage/schemas";
import { heroSettingsSchema } from "@/server/settings/schemas";

/** Ana sayfa içeriği şemaları (şartname 9). */

const MEDIA_ID = "22222222-2222-4222-8222-222222222222";
const OTHER_MEDIA = "33333333-3333-4333-8333-333333333333";

function paths(result: { error?: { issues: { path: unknown[] }[] } }) {
  return result.error?.issues.map((issue) => issue.path.join(".")) ?? [];
}

describe("neden bizi tercih etmelisiniz şeması", () => {
  const row = {
    id: "",
    titleTr: "Hızlı teslimat",
    titleEn: "Fast delivery",
    descriptionTr: "",
    descriptionEn: "",
    iconMediaId: "",
    isActive: true,
  };

  it("geçerli maddeyi kabul eder ve boş kimliği null yapar", () => {
    const result = homepageFeaturesSchema.safeParse({ features: [row] });

    expect(result.success).toBe(true);
    expect(result.data?.features[0]?.id).toBeNull();
    expect(result.data?.features[0]?.iconMediaId).toBeNull();
  });

  it("tamamen boş satırı atar", () => {
    const empty = { ...row, titleTr: "", titleEn: "", descriptionTr: "", descriptionEn: "" };
    const result = homepageFeaturesSchema.safeParse({ features: [row, empty] });

    expect(result.data?.features).toHaveLength(1);
  });

  it("her iki dilde başlık ister", () => {
    const result = homepageFeaturesSchema.safeParse({ features: [{ ...row, titleEn: "" }] });

    expect(result.success).toBe(false);
    expect(paths(result)).toContain("features.0.titleEn");
  });
});

describe("mağaza fotoğrafı şeması", () => {
  const photo = { mediaAssetId: MEDIA_ID, altTextTr: "", altTextEn: "", isActive: true };

  it("geçerli listeyi kabul eder", () => {
    expect(storePhotosSchema.safeParse({ photos: [photo] }).success).toBe(true);
  });

  it("boş listeyi kabul eder", () => {
    expect(storePhotosSchema.safeParse({ photos: [] }).success).toBe(true);
  });

  it("aynı görselin tekrarını reddeder", () => {
    const result = storePhotosSchema.safeParse({ photos: [photo, photo] });

    expect(result.success).toBe(false);
    expect(paths(result)).toContain("photos");
  });

  it("farklı görselleri kabul eder", () => {
    const result = storePhotosSchema.safeParse({
      photos: [photo, { ...photo, mediaAssetId: OTHER_MEDIA }],
    });

    expect(result.success).toBe(true);
  });

  it("geçersiz görsel kimliğini reddeder", () => {
    expect(
      storePhotosSchema.safeParse({ photos: [{ ...photo, mediaAssetId: "abc" }] }).success,
    ).toBe(false);
  });
});

describe("hero ayarları şeması", () => {
  const hero = {
    heroTitleTr: "Başlık",
    heroTitleEn: "Title",
    heroDescriptionTr: "",
    heroDescriptionEn: "",
    heroPrimaryButtonTextTr: "",
    heroPrimaryButtonTextEn: "",
    heroSecondaryButtonTextTr: "",
    heroSecondaryButtonTextEn: "",
    heroImageMediaId: "",
    heroImageAltTr: "",
    heroImageAltEn: "",
  };

  it("görsel seçilmediğinde null döner", () => {
    const result = heroSettingsSchema.safeParse(hero);

    expect(result.success).toBe(true);
    expect(result.data?.heroImageMediaId).toBeNull();
  });

  it("geçerli görsel kimliğini kabul eder", () => {
    const result = heroSettingsSchema.safeParse({ ...hero, heroImageMediaId: MEDIA_ID });

    expect(result.data?.heroImageMediaId).toBe(MEDIA_ID);
  });

  it("geçersiz görsel kimliğini reddeder", () => {
    expect(heroSettingsSchema.safeParse({ ...hero, heroImageMediaId: "abc" }).success).toBe(false);
  });

  it("alternatif metni iki dilde saklar", () => {
    const result = heroSettingsSchema.safeParse({
      ...hero,
      heroImageAltTr: "Mağaza görünümü",
      heroImageAltEn: "Store view",
    });

    expect(result.data?.heroImageAltTr).toBe("Mağaza görünümü");
    expect(result.data?.heroImageAltEn).toBe("Store view");
  });
});
