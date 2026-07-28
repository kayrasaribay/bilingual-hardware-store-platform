import { createHash, randomBytes, randomUUID } from "node:crypto";

import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * Ürün servisi entegrasyon testleri (şartname 18.4, 30.2, 39.2).
 * Yetkilendirme, benzersizlik, yayınlama doğrulaması, görsel/teknik özellik
 * yazımı, arama, filtreleme, sıralama ve sayfalama gerçek veritabanına karşı
 * doğrulanır.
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
  applyBulkAction,
  archiveProduct,
  createProduct,
  deleteProduct,
  duplicateProduct,
  getProductDetail,
  listProducts,
  updateProduct,
} = await import("@/server/products/service");

type Input = Parameters<typeof createProduct>[0];

let categoryId = "";
let brandId = "";

function input(overrides: Partial<Input> = {}): Input {
  return {
    nameTr: "PVC Boru",
    nameEn: "PVC Pipe",
    slugTr: "pvc-boru",
    slugEn: "pvc-pipe",
    categoryId,
    brandId: null,
    sku: null,
    externalId: null,
    stockStatus: "IN_STOCK",
    salesUnit: "PIECE",
    customUnitTr: null,
    customUnitEn: null,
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
  } as Input;
}

const defaultFilters = {
  search: "",
  categoryId: null,
  brandId: null,
  publicationStatus: null,
  stockStatus: null,
  sort: "guncel" as const,
  page: 1,
};

async function signIn() {
  const admin = await prisma.adminUser.create({
    data: {
      fullName: "Ürün Testi",
      username: `urun-${randomBytes(4).toString("hex")}`,
      email: `urun-${randomBytes(4).toString("hex")}@ornek.test`,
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
  return admin;
}

/** Görsel doğrulaması için gerçek bir medya kaydı gerekir. */
async function createMedia(): Promise<string> {
  const media = await prisma.mediaAsset.create({
    data: {
      storageProvider: "local",
      storageKey: `test/${randomUUID()}.png`,
      originalFilename: "test.png",
      mimeType: "image/png",
      sizeBytes: 10,
    },
    select: { id: true },
  });

  return media.id;
}

beforeEach(async () => {
  sessionCookie.value = undefined;
  await prisma.redirect.deleteMany();
  await prisma.product.deleteMany();
  await prisma.mediaAsset.deleteMany();
  await prisma.category.deleteMany();
  await prisma.brand.deleteMany();
  await prisma.adminSession.deleteMany();
  await prisma.adminUser.deleteMany();

  const category = await prisma.category.create({
    data: {
      translations: {
        create: [
          { locale: "TR", name: "Tesisat", slug: "tesisat" },
          { locale: "EN", name: "Plumbing", slug: "plumbing" },
        ],
      },
    },
    select: { id: true },
  });

  const brand = await prisma.brand.create({
    data: { name: "Örnek Marka", slug: "ornek-marka" },
    select: { id: true },
  });

  categoryId = category.id;
  brandId = brand.id;
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("ürün yetkilendirmesi", () => {
  it("oturum yokken ürün oluşturmayı reddeder", async () => {
    await expect(createProduct(input())).rejects.toThrow("REDIRECT:/admin/login");
    expect(await prisma.product.count()).toBe(0);
  });

  it("oturum yokken güncellemeyi reddeder", async () => {
    await signIn();
    const id = await createProduct(input());
    sessionCookie.value = undefined;

    await expect(updateProduct(id, input({ nameTr: "Değişti" }))).rejects.toThrow(
      "REDIRECT:/admin/login",
    );

    expect((await getProductDetail(id))?.nameTr).toBe("PVC Boru");
  });

  it("oturum yokken silmeyi ve arşivlemeyi reddeder", async () => {
    await signIn();
    const id = await createProduct(input());
    sessionCookie.value = undefined;

    await expect(deleteProduct(id)).rejects.toThrow("REDIRECT:/admin/login");
    await expect(archiveProduct(id)).rejects.toThrow("REDIRECT:/admin/login");
    expect(await prisma.product.count()).toBe(1);
  });

  it("oturum yokken toplu işlem yapılamaz", async () => {
    await signIn();
    const id = await createProduct(input());
    sessionCookie.value = undefined;

    await expect(applyBulkAction("pasif", [id])).rejects.toThrow("REDIRECT:/admin/login");
  });
});

describe("ürün oluşturma", () => {
  it("iki dilde çeviriyle kaydeder", async () => {
    await signIn();

    const id = await createProduct(input({ usageAreasTr: ["İç mekan"] }));
    const detail = await getProductDetail(id);

    expect(detail?.nameEn).toBe("PVC Pipe");
    expect(detail?.slugEn).toBe("pvc-pipe");
    expect(detail?.usageAreasTr).toEqual(["İç mekan"]);
    expect(await prisma.productTranslation.count({ where: { productId: id } })).toBe(2);
  });

  it("aynı dilde kullanılmış slug'ı reddeder", async () => {
    await signIn();
    await createProduct(input());

    await expect(
      createProduct(input({ nameTr: "Başka", nameEn: "Other", slugEn: "other" })),
    ).rejects.toThrow("Bu slug başka bir üründe kullanılıyor.");

    expect(await prisma.product.count()).toBe(1);
  });

  it("farklı dillerde aynı slug'a izin verir", async () => {
    await signIn();
    await createProduct(input({ slugTr: "boru", slugEn: "pipe" }));

    const id = await createProduct(
      input({ nameTr: "Pipe", nameEn: "Boru", slugTr: "pipe", slugEn: "boru" }),
    );

    expect(id).toBeTruthy();
  });

  it("kullanılmış ürün kodunu reddeder", async () => {
    await signIn();
    await createProduct(input({ sku: "ABC-1" }));

    await expect(
      createProduct(input({ slugTr: "ikinci", slugEn: "second", sku: "ABC-1" })),
    ).rejects.toThrow("Bu ürün kodu başka bir üründe kullanılıyor.");
  });

  it("kullanılmış harici ürün kodunu reddeder", async () => {
    await signIn();
    await createProduct(input({ externalId: "X-1" }));

    await expect(
      createProduct(input({ slugTr: "ikinci", slugEn: "second", externalId: "X-1" })),
    ).rejects.toThrow("Bu harici ürün kodu başka bir üründe kullanılıyor.");
  });

  it("bulunmayan kategoriyi reddeder", async () => {
    await signIn();

    await expect(
      createProduct(input({ categoryId: "11111111-1111-4111-8111-111111111111" })),
    ).rejects.toThrow("Seçilen kategori bulunamadı.");
  });

  it("pasif kategoriye ürün bağlamaz", async () => {
    await signIn();
    await prisma.category.update({ where: { id: categoryId }, data: { isActive: false } });

    await expect(createProduct(input())).rejects.toThrow("Pasif bir kategoriye ürün bağlanamaz.");
  });

  it("pasif markayı reddeder", async () => {
    await signIn();
    await prisma.brand.update({ where: { id: brandId }, data: { isActive: false } });

    await expect(createProduct(input({ brandId }))).rejects.toThrow("Pasif bir marka seçilemez.");
  });

  it("bulunmayan görseli reddeder", async () => {
    await signIn();

    await expect(
      createProduct(
        input({
          images: [
            {
              mediaAssetId: "11111111-1111-4111-8111-111111111111",
              altTextTr: "",
              altTextEn: "",
            },
          ],
        }),
      ),
    ).rejects.toThrow("Seçilen görsellerden biri bulunamadı.");

    expect(await prisma.product.count()).toBe(0);
  });
});

describe("yayınlama doğrulaması", () => {
  it("eksik kısa açıklamayla yayınlamayı engeller", async () => {
    await signIn();

    await expect(
      createProduct(input({ publicationStatus: "PUBLISHED", shortDescriptionEn: "" })),
    ).rejects.toThrow("Ürün yayına alınamaz");

    expect(await prisma.product.count()).toBe(0);
  });

  it("tam üründe yayınlamaya izin verir", async () => {
    await signIn();
    const id = await createProduct(input({ publicationStatus: "PUBLISHED" }));

    expect((await getProductDetail(id))?.publicationStatus).toBe("PUBLISHED");
  });

  it("ilk yayında yayın tarihini doldurur", async () => {
    await signIn();
    const id = await createProduct(input());

    await updateProduct(id, input({ publicationStatus: "PUBLISHED" }));

    expect((await getProductDetail(id))?.publishedAt).toBeInstanceOf(Date);
  });
});

describe("görseller ve teknik özellikler", () => {
  it("görselleri verilen sırada kaydeder ve ilkini ana görsel yapar", async () => {
    await signIn();
    const first = await createMedia();
    const second = await createMedia();

    const id = await createProduct(
      input({
        images: [
          { mediaAssetId: second, altTextTr: "İkinci", altTextEn: "Second" },
          { mediaAssetId: first, altTextTr: "", altTextEn: "" },
        ],
      }),
    );

    const rows = await prisma.productImage.findMany({
      where: { productId: id },
      orderBy: { sortOrder: "asc" },
    });

    expect(rows.map((row) => row.mediaAssetId)).toEqual([second, first]);
    expect(rows[0]?.sortOrder).toBe(0);
    // Boş alternatif metin ürün adından üretilir (şartname 23.4).
    expect(rows[1]?.altTextTr).toBe("PVC Boru");
    expect(rows[1]?.altTextEn).toBe("PVC Pipe");
  });

  it("güncellemede görsel sırasını değiştirir", async () => {
    await signIn();
    const first = await createMedia();
    const second = await createMedia();

    const id = await createProduct(
      input({
        images: [
          { mediaAssetId: first, altTextTr: "", altTextEn: "" },
          { mediaAssetId: second, altTextTr: "", altTextEn: "" },
        ],
      }),
    );

    await updateProduct(
      id,
      input({
        images: [
          { mediaAssetId: second, altTextTr: "", altTextEn: "" },
          { mediaAssetId: first, altTextTr: "", altTextEn: "" },
        ],
      }),
    );

    const rows = await prisma.productImage.findMany({
      where: { productId: id },
      orderBy: { sortOrder: "asc" },
    });

    expect(rows.map((row) => row.mediaAssetId)).toEqual([second, first]);
    expect(rows).toHaveLength(2);
  });

  it("teknik özellikleri sırayla yazar ve günceller", async () => {
    await signIn();
    const id = await createProduct(
      input({
        specifications: [
          { labelTr: "Çap", labelEn: "Diameter", valueTr: "50 mm", valueEn: "50 mm" },
          { labelTr: "Malzeme", labelEn: "Material", valueTr: "PVC", valueEn: "PVC" },
        ],
      }),
    );

    expect(await prisma.productSpecification.count({ where: { productId: id } })).toBe(2);

    await updateProduct(
      id,
      input({
        specifications: [{ labelTr: "Uzunluk", labelEn: "Length", valueTr: "3 m", valueEn: "3 m" }],
      }),
    );

    const rows = await prisma.productSpecification.findMany({ where: { productId: id } });

    expect(rows).toHaveLength(1);
    expect(rows[0]?.labelTr).toBe("Uzunluk");
    expect(rows[0]?.sortOrder).toBe(0);
  });

  it("güncelleme hatasında görseller eski hâlinde kalır", async () => {
    await signIn();
    const media = await createMedia();
    const id = await createProduct(
      input({ images: [{ mediaAssetId: media, altTextTr: "İlk", altTextEn: "First" }] }),
    );

    // Başka bir ürünün slug'ı alınmaya çalışılırsa güncelleme reddedilir.
    await createProduct(input({ slugTr: "baska", slugEn: "other", nameTr: "Başka" }));

    await expect(updateProduct(id, input({ slugTr: "baska" }))).rejects.toThrow(
      "Bu slug başka bir üründe kullanılıyor.",
    );

    const rows = await prisma.productImage.findMany({ where: { productId: id } });

    expect(rows).toHaveLength(1);
    expect(rows[0]?.altTextTr).toBe("İlk");
  });
});

describe("arşivleme, silme ve çoğaltma", () => {
  it("arşivleme ürünü pasife alır ve tarih yazar", async () => {
    await signIn();
    const id = await createProduct(input({ publicationStatus: "PUBLISHED" }));

    await archiveProduct(id);

    const product = await prisma.product.findUniqueOrThrow({ where: { id } });

    expect(product.publicationStatus).toBe("ARCHIVED");
    expect(product.isActive).toBe(false);
    expect(product.archivedAt).toBeInstanceOf(Date);
  });

  it("kalıcı silme bağlı kayıtları temizler, medya dosyasını bırakır", async () => {
    await signIn();
    const media = await createMedia();
    const id = await createProduct(
      input({
        images: [{ mediaAssetId: media, altTextTr: "", altTextEn: "" }],
        specifications: [{ labelTr: "Çap", labelEn: "Diameter", valueTr: "50", valueEn: "50" }],
      }),
    );

    await deleteProduct(id);

    expect(await prisma.product.count()).toBe(0);
    expect(await prisma.productImage.count()).toBe(0);
    expect(await prisma.productSpecification.count()).toBe(0);
    // Medya kaydı silinmez; başka kayıtlarda kullanılabilir (şartname 18.7).
    expect(await prisma.mediaAsset.count()).toBe(1);
  });

  it("çoğaltılan ürün taslak olur ve ürün kodu kopyalanmaz", async () => {
    await signIn();
    const id = await createProduct(
      input({ publicationStatus: "PUBLISHED", sku: "ABC-1", isActive: true }),
    );

    const copyId = await duplicateProduct(id);
    const copy = await getProductDetail(copyId);

    expect(copy?.publicationStatus).toBe("DRAFT");
    expect(copy?.isActive).toBe(false);
    expect(copy?.sku).toBeNull();
    expect(copy?.nameTr).toBe("PVC Boru (kopya)");
    expect(copy?.slugTr).not.toBe("pvc-boru");
  });
});

describe("liste, arama, filtre ve sayfalama", () => {
  async function seedProducts() {
    await signIn();

    await createProduct(
      input({
        nameTr: "Aaa Boru",
        nameEn: "Aaa Pipe",
        slugTr: "aaa-boru",
        slugEn: "aaa-pipe",
        sku: "SKU-1",
        publicationStatus: "PUBLISHED",
      }),
    );
    await createProduct(
      input({
        nameTr: "Bbb Boya",
        nameEn: "Bbb Paint",
        slugTr: "bbb-boya",
        slugEn: "bbb-paint",
        brandId,
        stockStatus: "OUT_OF_STOCK",
      }),
    );
    await createProduct(
      input({
        nameTr: "Ccc Vida",
        nameEn: "Ccc Screw",
        slugTr: "ccc-vida",
        slugEn: "ccc-screw",
      }),
    );
  }

  it("tüm ürünleri listeler", async () => {
    await seedProducts();

    const result = await listProducts(defaultFilters);

    expect(result.total).toBe(3);
    expect(result.items).toHaveLength(3);
    expect(result.pageCount).toBe(1);
  });

  it("ürün adıyla arar", async () => {
    await seedProducts();

    const result = await listProducts({ ...defaultFilters, search: "boya" });

    expect(result.total).toBe(1);
    expect(result.items[0]?.nameTr).toBe("Bbb Boya");
  });

  it("ürün koduyla arar", async () => {
    await seedProducts();

    expect((await listProducts({ ...defaultFilters, search: "SKU-1" })).total).toBe(1);
  });

  it("marka adıyla arar", async () => {
    await seedProducts();

    const result = await listProducts({ ...defaultFilters, search: "Örnek Marka" });

    expect(result.total).toBe(1);
    expect(result.items[0]?.brandName).toBe("Örnek Marka");
  });

  it("yayın durumuna göre filtreler", async () => {
    await seedProducts();

    expect((await listProducts({ ...defaultFilters, publicationStatus: "PUBLISHED" })).total).toBe(
      1,
    );
  });

  it("stok durumuna göre filtreler", async () => {
    await seedProducts();

    expect((await listProducts({ ...defaultFilters, stockStatus: "OUT_OF_STOCK" })).total).toBe(1);
  });

  it("markaya göre filtreler", async () => {
    await seedProducts();

    expect((await listProducts({ ...defaultFilters, brandId })).total).toBe(1);
  });

  it("ada göre sıralar", async () => {
    await seedProducts();

    const asc = await listProducts({ ...defaultFilters, sort: "ad-az" });
    const desc = await listProducts({ ...defaultFilters, sort: "ad-za" });

    expect(asc.items.map((item) => item.nameTr)).toEqual(["Aaa Boru", "Bbb Boya", "Ccc Vida"]);
    expect(desc.items[0]?.nameTr).toBe("Ccc Vida");
  });

  it("sayfalama uygular", async () => {
    await seedProducts();

    const first = await listProducts({ ...defaultFilters, sort: "ad-az", page: 1 });

    expect(first.total).toBe(3);

    // Sayfa boyutundan büyük bir sayfa istendiğinde sonuç boş döner.
    const outOfRange = await listProducts({ ...defaultFilters, page: 5 });

    expect(outOfRange.items).toHaveLength(0);
    expect(outOfRange.total).toBe(3);
  });

  it("ana görsel ve görsel sayısını döndürür", async () => {
    await signIn();
    const media = await createMedia();
    await createProduct(input({ images: [{ mediaAssetId: media, altTextTr: "", altTextEn: "" }] }));

    const result = await listProducts(defaultFilters);

    expect(result.items[0]?.mainImageMediaId).toBe(media);
    expect(result.items[0]?.imageCount).toBe(1);
  });
});

describe("toplu işlemler", () => {
  it("seçili ürünleri pasife alır", async () => {
    await signIn();
    const first = await createProduct(input());
    const second = await createProduct(input({ slugTr: "ikinci", slugEn: "second" }));

    const result = await applyBulkAction("pasif", [first, second]);

    expect(result.changed).toBe(2);
    expect(await prisma.product.count({ where: { isActive: false } })).toBe(2);
  });

  it("zorunlu alanı eksik ürünü yayınlamaz", async () => {
    await signIn();
    const complete = await createProduct(input());
    const incomplete = await createProduct(
      input({ slugTr: "eksik", slugEn: "missing", shortDescriptionEn: "" }),
    );

    const result = await applyBulkAction("yayinla", [complete, incomplete]);

    expect(result.changed).toBe(1);
    expect(result.skipped).toBe(1);
    expect(
      (await prisma.product.findUniqueOrThrow({ where: { id: incomplete } })).publicationStatus,
    ).toBe("DRAFT");
  });

  it("seçim yapılmadan işlem yapmaz", async () => {
    await signIn();

    await expect(applyBulkAction("pasif", [])).rejects.toThrow("Önce en az bir ürün seçin.");
  });

  it("öne çıkan durumunu değiştirir", async () => {
    await signIn();
    const id = await createProduct(input());

    await applyBulkAction("one-cikar", [id]);

    expect((await prisma.product.findUniqueOrThrow({ where: { id } })).isFeatured).toBe(true);
  });
});

describe("ürün slug değişikliğinde yönlendirme", () => {
  it("iki dil için eski adresi kaydeder", async () => {
    await signIn();
    const id = await createProduct(input());

    await updateProduct(id, input({ slugTr: "pvc-boru-50", slugEn: "pvc-pipe-50" }));

    const redirects = await prisma.redirect.findMany({ orderBy: { sourcePath: "asc" } });

    expect(redirects.map((row) => [row.sourcePath, row.destinationPath])).toEqual([
      ["/en/products/plumbing/pvc-pipe", "/en/products/plumbing/pvc-pipe-50"],
      ["/tr/urunler/tesisat/pvc-boru", "/tr/urunler/tesisat/pvc-boru-50"],
    ]);
  });

  it("slug değişmediğinde yönlendirme oluşturmaz", async () => {
    await signIn();
    const id = await createProduct(input());

    await updateProduct(id, input({ nameTr: "PVC Boru 50" }));

    expect(await prisma.redirect.count()).toBe(0);
  });
});
