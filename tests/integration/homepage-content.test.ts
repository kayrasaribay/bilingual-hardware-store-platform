import { createHash, randomBytes, randomUUID } from "node:crypto";

import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * Ana sayfa içeriği servisi (şartname 9.1, 9.6, 39.2).
 * Yetkilendirme, sıralama, aktif/pasif ve medya doğrulaması gerçek
 * veritabanına karşı denenir.
 */

const sessionCookie: { value: string | undefined } = { value: undefined };

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) =>
      sessionCookie.value === undefined ? undefined : { name, value: sessionCookie.value },
    set: () => undefined,
    delete: () => undefined,
  }),
}));

vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`REDIRECT:${url}`);
  },
}));

const { prisma } = await import("@/lib/db/client");
const {
  getPublicHomepageFeatures,
  getPublicStorePhotos,
  listHomepageFeatures,
  listStorePhotos,
  saveHomepageFeatures,
  saveStorePhotos,
} = await import("@/server/homepage/service");

function feature(overrides: Record<string, unknown> = {}) {
  return {
    id: null,
    titleTr: "Hızlı teslimat",
    titleEn: "Fast delivery",
    descriptionTr: "Aynı gün teslim.",
    descriptionEn: "Same day delivery.",
    iconMediaId: null,
    isActive: true,
    ...overrides,
  } as Parameters<typeof saveHomepageFeatures>[0]["features"][number];
}

async function createMedia(): Promise<string> {
  const media = await prisma.mediaAsset.create({
    data: {
      storageProvider: "local",
      storageKey: `test/${randomUUID()}.png`,
      originalFilename: "t.png",
      mimeType: "image/png",
      sizeBytes: 1,
    },
    select: { id: true },
  });

  return media.id;
}

async function signIn() {
  const admin = await prisma.adminUser.create({
    data: {
      fullName: "Ana Sayfa Testi",
      username: `anasayfa-${randomBytes(4).toString("hex")}`,
      email: `anasayfa-${randomBytes(4).toString("hex")}@ornek.test`,
      passwordHash: "test-ozet",
    },
  });

  const token = randomBytes(32).toString("base64url");

  await prisma.adminSession.create({
    data: {
      tokenHash: createHash("sha256").update(token).digest("hex"),
      adminUserId: admin.id,
      expiresAt: new Date(Date.now() + 60 * 60 * 1000),
    },
  });

  sessionCookie.value = token;
}

beforeEach(async () => {
  sessionCookie.value = undefined;
  await prisma.storePhoto.deleteMany();
  await prisma.homepageFeature.deleteMany();
  await prisma.mediaAsset.deleteMany();
  await prisma.adminSession.deleteMany();
  await prisma.adminUser.deleteMany();
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("neden bizi tercih etmelisiniz yetkilendirmesi", () => {
  it("oturum yokken kaydetmeyi reddeder", async () => {
    await expect(saveHomepageFeatures({ features: [feature()] })).rejects.toThrow(
      "REDIRECT:/admin/login",
    );

    expect(await prisma.homepageFeature.count()).toBe(0);
  });
});

describe("neden bizi tercih etmelisiniz listesi", () => {
  it("iki dilde çeviriyle kaydeder", async () => {
    await signIn();
    await saveHomepageFeatures({ features: [feature()] });

    const rows = await listHomepageFeatures();

    expect(rows).toHaveLength(1);
    expect(rows[0]?.titleTr).toBe("Hızlı teslimat");
    expect(rows[0]?.titleEn).toBe("Fast delivery");
    expect(await prisma.homepageFeatureTranslation.count()).toBe(2);
  });

  it("verilen sırayı kaydeder", async () => {
    await signIn();
    await saveHomepageFeatures({
      features: [
        feature({ titleTr: "Birinci", titleEn: "First" }),
        feature({ titleTr: "İkinci", titleEn: "Second" }),
      ],
    });

    expect((await listHomepageFeatures()).map((row) => row.titleTr)).toEqual(["Birinci", "İkinci"]);

    const [first, second] = await listHomepageFeatures();

    await saveHomepageFeatures({
      features: [
        { ...second!, id: second!.id },
        { ...first!, id: first!.id },
      ],
    });

    expect((await listHomepageFeatures()).map((row) => row.titleTr)).toEqual(["İkinci", "Birinci"]);
  });

  it("gönderilmeyen maddeyi siler", async () => {
    await signIn();
    await saveHomepageFeatures({
      features: [feature({ titleTr: "Kalacak" }), feature({ titleTr: "Silinecek" })],
    });

    const kept = (await listHomepageFeatures())[0];

    await saveHomepageFeatures({ features: [{ ...kept!, id: kept!.id }] });

    expect(await prisma.homepageFeature.count()).toBe(1);
    // Çeviriler de birlikte silinir.
    expect(await prisma.homepageFeatureTranslation.count()).toBe(2);
  });

  it("pasif madde halka açık listede görünmez", async () => {
    await signIn();
    await saveHomepageFeatures({
      features: [feature({ titleTr: "Aktif" }), feature({ titleTr: "Pasif", isActive: false })],
    });

    const publicFeatures = await getPublicHomepageFeatures("TR");

    expect(publicFeatures.map((item) => item.title)).toEqual(["Aktif"]);
  });

  it("İngilizce sayfada İngilizce başlık döner", async () => {
    await signIn();
    await saveHomepageFeatures({ features: [feature()] });

    expect((await getPublicHomepageFeatures("EN"))[0]?.title).toBe("Fast delivery");
  });

  it("bulunmayan ikon görselini reddeder ve hiçbir kayıt oluşturmaz", async () => {
    await signIn();

    await expect(
      saveHomepageFeatures({
        features: [feature({ iconMediaId: "11111111-1111-4111-8111-111111111111" })],
      }),
    ).rejects.toThrow("Seçilen görsellerden biri bulunamadı.");

    expect(await prisma.homepageFeature.count()).toBe(0);
  });

  it("geçerli ikon görselini kaydeder", async () => {
    await signIn();
    const media = await createMedia();

    await saveHomepageFeatures({ features: [feature({ iconMediaId: media })] });

    expect((await listHomepageFeatures())[0]?.iconMediaId).toBe(media);
  });
});

describe("mağaza fotoğrafları", () => {
  it("oturum yokken kaydetmeyi reddeder", async () => {
    const media = await createMedia();

    await expect(
      saveStorePhotos({
        photos: [{ mediaAssetId: media, altTextTr: "", altTextEn: "", isActive: true }],
      }),
    ).rejects.toThrow("REDIRECT:/admin/login");

    expect(await prisma.storePhoto.count()).toBe(0);
  });

  it("verilen sırayı ve alternatif metinleri kaydeder", async () => {
    await signIn();
    const first = await createMedia();
    const second = await createMedia();

    await saveStorePhotos({
      photos: [
        { mediaAssetId: second, altTextTr: "İkinci", altTextEn: "Second", isActive: true },
        { mediaAssetId: first, altTextTr: "Birinci", altTextEn: "First", isActive: true },
      ],
    });

    const rows = await listStorePhotos();

    expect(rows.map((row) => row.mediaAssetId)).toEqual([second, first]);
    expect(rows[0]?.altTextTr).toBe("İkinci");
  });

  it("pasif fotoğraf halka açık listede görünmez", async () => {
    await signIn();
    const first = await createMedia();
    const second = await createMedia();

    await saveStorePhotos({
      photos: [
        { mediaAssetId: first, altTextTr: "Aktif", altTextEn: "Active", isActive: true },
        { mediaAssetId: second, altTextTr: "Pasif", altTextEn: "Hidden", isActive: false },
      ],
    });

    const photos = await getPublicStorePhotos("TR");

    expect(photos).toHaveLength(1);
    expect(photos[0]?.alt).toBe("Aktif");
  });

  it("dile göre alternatif metin döner", async () => {
    await signIn();
    const media = await createMedia();

    await saveStorePhotos({
      photos: [{ mediaAssetId: media, altTextTr: "Mağaza", altTextEn: "Store", isActive: true }],
    });

    expect((await getPublicStorePhotos("EN"))[0]?.alt).toBe("Store");
  });

  it("bulunmayan görselde hiçbir kayıt oluşmaz", async () => {
    await signIn();
    const media = await createMedia();

    await saveStorePhotos({
      photos: [{ mediaAssetId: media, altTextTr: "", altTextEn: "", isActive: true }],
    });

    await expect(
      saveStorePhotos({
        photos: [
          {
            mediaAssetId: "11111111-1111-4111-8111-111111111111",
            altTextTr: "",
            altTextEn: "",
            isActive: true,
          },
        ],
      }),
    ).rejects.toThrow("Seçilen görsellerden biri bulunamadı.");

    // Önceki kayıt silinmemiş olmalıdır (transaction'a hiç girilmez).
    expect(await prisma.storePhoto.count()).toBe(1);
  });

  it("boş liste galeriyi temizler", async () => {
    await signIn();
    const media = await createMedia();

    await saveStorePhotos({
      photos: [{ mediaAssetId: media, altTextTr: "", altTextEn: "", isActive: true }],
    });
    await saveStorePhotos({ photos: [] });

    expect(await prisma.storePhoto.count()).toBe(0);
    expect(await getPublicStorePhotos("TR")).toEqual([]);
    // Medya kaydı silinmez; başka yerde kullanılabilir.
    expect(await prisma.mediaAsset.count()).toBe(1);
  });
});
