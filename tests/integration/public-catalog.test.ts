import { randomUUID } from "node:crypto";

import { afterAll, beforeEach, describe, expect, it } from "vitest";

/**
 * Halka açık katalog sorguları (şartname 10, 11, 13, 39.2).
 * Yalnızca yayında ve aktif kayıtların göründüğü, arama ve filtrelerin
 * doğru çalıştığı gerçek veritabanına karşı doğrulanır.
 */

const { prisma } = await import("@/lib/db/client");
const {
  findCategoryBySlug,
  getFeaturedProducts,
  getHomeCategories,
  getPublicBrands,
  getPublicCategoryTree,
  getPublicProduct,
  listCatalogProducts,
} = await import("@/server/public/catalog");

const baseQuery = {
  locale: "TR" as const,
  search: "",
  categorySlug: null,
  subcategorySlug: null,
  brandSlug: null,
  stockStatus: null,
  sort: "varsayilan" as const,
  page: 1,
};

let parentId = "";
let childId = "";
let brandId = "";

async function createProduct(options: {
  nameTr: string;
  nameEn: string;
  slug: string;
  categoryId?: string;
  brandId?: string | null;
  published?: boolean;
  featured?: boolean;
  sku?: string | null;
  stockStatus?: "IN_STOCK" | "OUT_OF_STOCK";
  shortDescriptionTr?: string;
  specValue?: string;
}) {
  return prisma.product.create({
    data: {
      categoryId: options.categoryId ?? childId,
      brandId: options.brandId ?? null,
      sku: options.sku ?? null,
      stockStatus: options.stockStatus ?? "IN_STOCK",
      isFeatured: options.featured ?? false,
      isActive: options.published !== false,
      publicationStatus: options.published === false ? "DRAFT" : "PUBLISHED",
      publishedAt: options.published === false ? null : new Date(),
      translations: {
        create: [
          {
            locale: "TR",
            name: options.nameTr,
            slug: options.slug,
            shortDescription: options.shortDescriptionTr ?? "",
          },
          { locale: "EN", name: options.nameEn, slug: `${options.slug}-en` },
        ],
      },
      ...(options.specValue
        ? {
            specifications: {
              create: [
                {
                  labelTr: "Çap",
                  labelEn: "Diameter",
                  valueTr: options.specValue,
                  valueEn: options.specValue,
                },
              ],
            },
          }
        : {}),
    },
    select: { id: true },
  });
}

beforeEach(async () => {
  await prisma.product.deleteMany();
  await prisma.mediaAsset.deleteMany();
  await prisma.category.deleteMany();
  await prisma.brand.deleteMany();

  const parent = await prisma.category.create({
    data: {
      showOnHome: true,
      translations: {
        create: [
          { locale: "TR", name: "Tesisat", slug: "tesisat" },
          { locale: "EN", name: "Plumbing", slug: "plumbing" },
        ],
      },
    },
    select: { id: true },
  });

  const child = await prisma.category.create({
    data: {
      parentId: parent.id,
      translations: {
        create: [
          { locale: "TR", name: "PVC Borular", slug: "pvc-borular" },
          { locale: "EN", name: "PVC Pipes", slug: "pvc-pipes" },
        ],
      },
    },
    select: { id: true },
  });

  const brand = await prisma.brand.create({
    data: {
      name: "Örnek Marka",
      slug: "ornek-marka",
      translations: { create: [{ locale: "TR", description: "Açıklama" }] },
    },
    select: { id: true },
  });

  parentId = parent.id;
  childId = child.id;
  brandId = brand.id;
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("kategori ağacı", () => {
  it("iki seviyeyi döndürür", async () => {
    const tree = await getPublicCategoryTree("TR");

    expect(tree).toHaveLength(1);
    expect(tree[0]?.name).toBe("Tesisat");
    expect(tree[0]?.children[0]?.slug).toBe("pvc-borular");
  });

  it("İngilizce slug ve adları döndürür", async () => {
    const tree = await getPublicCategoryTree("EN");

    expect(tree[0]?.name).toBe("Plumbing");
    expect(tree[0]?.children[0]?.slug).toBe("pvc-pipes");
  });

  it("pasif kategoriyi göstermez", async () => {
    await prisma.category.update({ where: { id: childId }, data: { isActive: false } });

    expect((await getPublicCategoryTree("TR"))[0]?.children).toHaveLength(0);
  });

  it("ana sayfada yalnızca işaretli kategorileri gösterir", async () => {
    const home = await getHomeCategories("TR");

    expect(home.map((item) => item.slug)).toEqual(["tesisat"]);
  });

  it("slug ile kategori bulur ve diğer dildeki slug'ı verir", async () => {
    const category = await findCategoryBySlug("TR", "pvc-borular");

    expect(category?.name).toBe("PVC Borular");
    expect(category?.parentSlug).toBe("tesisat");
    expect(category?.alternateSlug).toBe("pvc-pipes");
  });
});

describe("katalog listesi", () => {
  it("yalnızca yayındaki ürünleri gösterir", async () => {
    await createProduct({ nameTr: "Yayında", nameEn: "Published", slug: "yayinda" });
    await createProduct({
      nameTr: "Taslak",
      nameEn: "Draft",
      slug: "taslak",
      published: false,
    });

    const result = await listCatalogProducts(baseQuery);

    expect(result.total).toBe(1);
    expect(result.items[0]?.name).toBe("Yayında");
  });

  it("arşivlenmiş ürünü gizler", async () => {
    const product = await createProduct({ nameTr: "Arşiv", nameEn: "Archived", slug: "arsiv" });
    await prisma.product.update({
      where: { id: product.id },
      data: { publicationStatus: "ARCHIVED", isActive: false, archivedAt: new Date() },
    });

    expect((await listCatalogProducts(baseQuery)).total).toBe(0);
  });

  it("ana kategori seçildiğinde alt kategori ürünlerini de listeler", async () => {
    await createProduct({ nameTr: "Alt üründe", nameEn: "In child", slug: "alt" });
    await createProduct({
      nameTr: "Ana kategoride",
      nameEn: "In parent",
      slug: "ana",
      categoryId: parentId,
    });

    const result = await listCatalogProducts({ ...baseQuery, categorySlug: "tesisat" });

    expect(result.total).toBe(2);
  });

  it("alt kategori seçildiğinde yalnızca ona bağlı ürünleri listeler", async () => {
    await createProduct({ nameTr: "Alt üründe", nameEn: "In child", slug: "alt" });
    await createProduct({
      nameTr: "Ana kategoride",
      nameEn: "In parent",
      slug: "ana",
      categoryId: parentId,
    });

    const result = await listCatalogProducts({ ...baseQuery, subcategorySlug: "pvc-borular" });

    expect(result.total).toBe(1);
    expect(result.items[0]?.name).toBe("Alt üründe");
  });

  it("markaya ve stok durumuna göre filtreler", async () => {
    await createProduct({ nameTr: "Markalı", nameEn: "Branded", slug: "markali", brandId });
    await createProduct({
      nameTr: "Stokta yok",
      nameEn: "Out",
      slug: "stokta-yok",
      stockStatus: "OUT_OF_STOCK",
    });

    expect((await listCatalogProducts({ ...baseQuery, brandSlug: "ornek-marka" })).total).toBe(1);
    expect((await listCatalogProducts({ ...baseQuery, stockStatus: "OUT_OF_STOCK" })).total).toBe(
      1,
    );
  });

  it("ürün adı, marka, ürün kodu, kısa açıklama ve teknik değerde arar", async () => {
    await createProduct({
      nameTr: "PVC Atık Su Borusu",
      nameEn: "PVC Waste Pipe",
      slug: "pvc-atik-su-borusu",
      brandId,
      sku: "SKU-123",
      shortDescriptionTr: "Dayanıklı boru",
      specValue: "50 mm",
    });
    await createProduct({ nameTr: "Boya", nameEn: "Paint", slug: "boya" });

    // "Tesisat" üst kategori adıdır; her iki ürün de altındadır.
    const expectations: [string, number][] = [
      ["atık", 1],
      ["Örnek Marka", 1],
      ["SKU-123", 1],
      ["Dayanıklı", 1],
      ["50 mm", 1],
      ["PVC Borular", 2],
      ["Tesisat", 2],
    ];

    for (const [term, expected] of expectations) {
      const result = await listCatalogProducts({ ...baseQuery, search: term });

      expect(result.total, `arama: ${term}`).toBe(expected);
    }
  });

  it("arama büyük-küçük harfe duyarsızdır", async () => {
    await createProduct({ nameTr: "Beyaz Boru", nameEn: "White Pipe", slug: "beyaz-boru" });

    expect((await listCatalogProducts({ ...baseQuery, search: "BEYAZ" })).total).toBe(1);
    expect((await listCatalogProducts({ ...baseQuery, search: "beyaz" })).total).toBe(1);
  });

  it("ada göre sıralar", async () => {
    await createProduct({ nameTr: "Ccc", nameEn: "Ccc", slug: "ccc" });
    await createProduct({ nameTr: "Aaa", nameEn: "Aaa", slug: "aaa" });

    const asc = await listCatalogProducts({ ...baseQuery, sort: "ad-az" });
    const desc = await listCatalogProducts({ ...baseQuery, sort: "ad-za" });

    expect(asc.items.map((item) => item.name)).toEqual(["Aaa", "Ccc"]);
    expect(desc.items[0]?.name).toBe("Ccc");
  });

  it("öne çıkan ürünleri önce sıralar", async () => {
    await createProduct({ nameTr: "Normal", nameEn: "Normal", slug: "normal" });
    await createProduct({
      nameTr: "Öne çıkan",
      nameEn: "Featured",
      slug: "one-cikan",
      featured: true,
    });

    const result = await listCatalogProducts({ ...baseQuery, sort: "one-cikan" });

    expect(result.items[0]?.name).toBe("Öne çıkan");
  });

  it("sayfa boyutunu aşan istekte boş sonuç döner", async () => {
    await createProduct({ nameTr: "Tek", nameEn: "Single", slug: "tek" });

    const result = await listCatalogProducts({ ...baseQuery, page: 3 });

    expect(result.items).toHaveLength(0);
    expect(result.total).toBe(1);
    expect(result.pageCount).toBe(1);
  });

  it("ana görsel ve alternatif metni döndürür", async () => {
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

    const product = await createProduct({
      nameTr: "Görselli",
      nameEn: "With image",
      slug: "gorsel",
    });
    await prisma.productImage.create({
      data: {
        productId: product.id,
        mediaAssetId: media.id,
        sortOrder: 0,
        altTextTr: "Ön görünüm",
      },
    });

    const result = await listCatalogProducts(baseQuery);

    expect(result.items[0]?.mainImageMediaId).toBe(media.id);
    expect(result.items[0]?.mainImageAlt).toBe("Ön görünüm");
  });

  it("alternatif metin boşsa ürün adını kullanır", async () => {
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

    const product = await createProduct({ nameTr: "Adsız alt", nameEn: "No alt", slug: "adsiz" });
    await prisma.productImage.create({
      data: { productId: product.id, mediaAssetId: media.id, sortOrder: 0 },
    });

    expect((await listCatalogProducts(baseQuery)).items[0]?.mainImageAlt).toBe("Adsız alt");
  });
});

describe("öne çıkan ürünler", () => {
  it("yalnızca yayındaki öne çıkanları döndürür", async () => {
    await createProduct({
      nameTr: "Öne çıkan",
      nameEn: "Featured",
      slug: "one-cikan",
      featured: true,
    });
    await createProduct({
      nameTr: "Taslak öne çıkan",
      nameEn: "Draft featured",
      slug: "taslak-one",
      featured: true,
      published: false,
    });
    await createProduct({ nameTr: "Normal", nameEn: "Normal", slug: "normal" });

    const featured = await getFeaturedProducts("TR");

    expect(featured).toHaveLength(1);
    expect(featured[0]?.name).toBe("Öne çıkan");
  });
});

describe("ürün detayı", () => {
  it("kendi kategori slug'ıyla açılır", async () => {
    await createProduct({ nameTr: "PVC Boru", nameEn: "PVC Pipe", slug: "pvc-boru" });

    const product = await getPublicProduct("TR", "pvc-borular", "pvc-boru");

    expect(product?.name).toBe("PVC Boru");
    expect(product?.categoryName).toBe("PVC Borular");
    expect(product?.parentCategoryName).toBe("Tesisat");
  });

  it("üst kategori slug'ıyla da açılır", async () => {
    await createProduct({ nameTr: "PVC Boru", nameEn: "PVC Pipe", slug: "pvc-boru" });

    expect(await getPublicProduct("TR", "tesisat", "pvc-boru")).not.toBeNull();
  });

  it("yanlış kategori slug'ında bulunamaz", async () => {
    await createProduct({ nameTr: "PVC Boru", nameEn: "PVC Pipe", slug: "pvc-boru" });

    expect(await getPublicProduct("TR", "boya", "pvc-boru")).toBeNull();
  });

  it("yayında olmayan ürünü göstermez", async () => {
    await createProduct({
      nameTr: "Taslak",
      nameEn: "Draft",
      slug: "taslak",
      published: false,
    });

    expect(await getPublicProduct("TR", "pvc-borular", "taslak")).toBeNull();
  });

  it("diğer dildeki adres için slug'ları verir", async () => {
    await createProduct({ nameTr: "PVC Boru", nameEn: "PVC Pipe", slug: "pvc-boru" });

    const product = await getPublicProduct("TR", "pvc-borular", "pvc-boru");

    expect(product?.alternate).toEqual({
      productSlug: "pvc-boru-en",
      categorySlug: "pvc-pipes",
    });
  });

  it("İngilizce sayfada İngilizce içerik döner", async () => {
    await createProduct({ nameTr: "PVC Boru", nameEn: "PVC Pipe", slug: "pvc-boru" });

    const product = await getPublicProduct("EN", "pvc-pipes", "pvc-boru-en");

    expect(product?.name).toBe("PVC Pipe");
    expect(product?.categoryName).toBe("PVC Pipes");
  });
});

describe("markalar", () => {
  it("aktif markaları döndürür", async () => {
    const brands = await getPublicBrands("TR");

    expect(brands).toHaveLength(1);
    expect(brands[0]?.description).toBe("Açıklama");
  });

  it("pasif markayı gizler", async () => {
    await prisma.brand.update({ where: { id: brandId }, data: { isActive: false } });

    expect(await getPublicBrands("TR")).toHaveLength(0);
  });

  it("yalnızca logosu olanları isteyebilir", async () => {
    expect(await getPublicBrands("TR", true)).toHaveLength(0);
  });
});
