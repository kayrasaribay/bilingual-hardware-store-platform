import { createHash, randomBytes } from "node:crypto";

import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * İçe ve dışa aktarma entegrasyon testleri (şartname 21, 22, 40.5).
 *
 * En önemli kural burada kanıtlanır: onay verilmeden hiçbir ürün, kategori
 * veya marka veritabanına yazılmaz (şartname 21.6, 21.10).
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
  applyImportJob,
  buildImportReportRows,
  cancelImportJob,
  getImportJob,
  listImportJobs,
  readColumnMapping,
  validateImportFile,
} = await import("@/server/import/service");
const { buildExportRows, buildExportCsv, buildExportXlsx } =
  await import("@/server/export/service");
const { buildTemplateXlsx } = await import("@/server/import/template");
const { parseCsv, readSpreadsheet } = await import("@/server/import/spreadsheet");
const { IMPORT_COLUMNS } = await import("@/server/import/columns");

type Options = Parameters<typeof validateImportFile>[1];

const HEADER = [
  "external_id",
  "sku",
  "name_tr",
  "name_en",
  "category_tr",
  "subcategory_tr",
  "brand",
  "short_description_tr",
  "short_description_en",
  "stock_status",
  "sales_unit",
  "featured",
  "active",
  "usage_areas_tr",
  "technical_specs",
];

type RowValues = Partial<Record<(typeof HEADER)[number], string>>;

function csvRow(values: RowValues): string {
  return HEADER.map((key) => `"${(values[key] ?? "").replace(/"/g, '""')}"`).join(",");
}

function csvFile(rows: RowValues[], name = "urunler.csv"): File {
  const content = [HEADER.map((key) => `"${key}"`).join(","), ...rows.map(csvRow)].join("\r\n");

  return new File([content], name, { type: "text/csv" });
}

function product(overrides: RowValues = {}): RowValues {
  return {
    external_id: "URN-1",
    sku: "PVC-1",
    name_tr: "PVC Boru",
    name_en: "PVC Pipe",
    category_tr: "Tesisat",
    short_description_tr: "Kısa açıklama",
    short_description_en: "Short description",
    stock_status: "IN_STOCK",
    sales_unit: "PIECE",
    ...overrides,
  };
}

function options(overrides: Partial<Options> = {}): Options {
  return {
    mode: "UPDATE_EXISTING",
    createMissingCategories: false,
    createMissingBrands: false,
    ...overrides,
  };
}

async function signIn() {
  const admin = await prisma.adminUser.create({
    data: {
      fullName: "İçe Aktarma Testi",
      username: `ice-${randomBytes(4).toString("hex")}`,
      email: `ice-${randomBytes(4).toString("hex")}@ornek.test`,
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

/** Testlerin çoğu var olan bir kategoriye yazar. */
async function createCategory(nameTr: string, parentId: string | null = null) {
  const category = await prisma.category.create({
    data: {
      parentId,
      isActive: true,
      translations: {
        create: [
          {
            locale: "TR",
            name: nameTr,
            slug: `${nameTr.toLowerCase()}-${randomBytes(3).toString("hex")}`,
          },
          {
            locale: "EN",
            name: nameTr,
            slug: `${nameTr.toLowerCase()}-en-${randomBytes(3).toString("hex")}`,
          },
        ],
      },
    },
  });

  return category.id;
}

async function clearCatalog() {
  await prisma.importRowResult.deleteMany();
  await prisma.importJob.deleteMany();
  await prisma.productSpecification.deleteMany();
  await prisma.productImage.deleteMany();
  await prisma.productTranslation.deleteMany();
  await prisma.product.deleteMany();
  await prisma.brandTranslation.deleteMany();
  await prisma.brand.deleteMany();
  await prisma.redirect.deleteMany();
  await prisma.categoryTranslation.deleteMany();
  await prisma.category.deleteMany();
}

beforeEach(async () => {
  sessionCookie.value = undefined;
  await clearCatalog();
  await prisma.adminSession.deleteMany();
  await prisma.adminUser.deleteMany();
});

afterAll(async () => {
  await clearCatalog();
  await prisma.adminSession.deleteMany();
  await prisma.adminUser.deleteMany();
  await prisma.$disconnect();
});

describe("yetkilendirme", () => {
  it("oturum yokken içe ve dışa aktarma işlemlerini reddeder", async () => {
    await expect(validateImportFile(csvFile([product()]), options())).rejects.toThrow(
      "REDIRECT:/admin/login",
    );
    await expect(applyImportJob("11111111-1111-1111-1111-111111111111")).rejects.toThrow(
      "REDIRECT:/admin/login",
    );
    await expect(cancelImportJob("11111111-1111-1111-1111-111111111111")).rejects.toThrow(
      "REDIRECT:/admin/login",
    );
    await expect(listImportJobs()).rejects.toThrow("REDIRECT:/admin/login");
    await expect(getImportJob("11111111-1111-1111-1111-111111111111")).rejects.toThrow(
      "REDIRECT:/admin/login",
    );
    await expect(buildImportReportRows("11111111-1111-1111-1111-111111111111")).rejects.toThrow(
      "REDIRECT:/admin/login",
    );
    await expect(buildExportRows({ kind: "all" })).rejects.toThrow("REDIRECT:/admin/login");
  });

  it("yetkisiz yükleme iş kaydı veya ürün oluşturmaz", async () => {
    await expect(validateImportFile(csvFile([product()]), options())).rejects.toThrow();

    expect(await prisma.importJob.count()).toBe(0);
    expect(await prisma.product.count()).toBe(0);
  });
});

describe("dosya kabulü", () => {
  beforeEach(async () => {
    await signIn();
    await createCategory("Tesisat");
  });

  it("geçerli CSV dosyasını doğrular", async () => {
    const result = await validateImportFile(csvFile([product()]), options());

    expect(result.accepted).toBe(true);
  });

  it("zorunlu sütun eksikse reddeder ve iş kaydı oluşturmaz", async () => {
    const file = new File(['"sku","name_tr"\r\n"A","Boru"'], "eksik.csv", { type: "text/csv" });
    const result = await validateImportFile(file, options());

    expect(result.accepted).toBe(false);
    expect(result.accepted === false && result.rejection.reason).toBe("missing-columns");
    expect(
      result.accepted === false &&
        result.rejection.reason === "missing-columns" &&
        result.rejection.columns,
    ).toContain("stock_status");
    expect(await prisma.importJob.count()).toBe(0);
  });

  it("desteklenmeyen uzantıyı reddeder", async () => {
    const file = new File(["veri"], "urunler.xls", { type: "application/vnd.ms-excel" });
    const result = await validateImportFile(file, options());

    expect(result.accepted === false && result.rejection.reason).toBe("unsupported");
  });

  it("boş dosyayı reddeder", async () => {
    const result = await validateImportFile(
      new File([], "bos.csv", { type: "text/csv" }),
      options(),
    );

    expect(result.accepted === false && result.rejection.reason).toBe("empty");
  });

  it("yalnızca başlık satırı olan dosyayı reddeder", async () => {
    const result = await validateImportFile(csvFile([]), options());

    expect(result.accepted === false && result.rejection.reason).toBe("no-rows");
  });

  it("sütun eşleştirmesini iş kaydına yazar", async () => {
    const result = await validateImportFile(
      new File(
        [
          '"name_tr","name_en","category_tr","short_description_tr","short_description_en","stock_status","sales_unit","fiyat"\r\n' +
            '"Boru","Pipe","Tesisat","Kısa","Short","IN_STOCK","PIECE","100"',
        ],
        "urunler.csv",
        { type: "text/csv" },
      ),
      options(),
    );

    expect(result.accepted).toBe(true);

    if (!result.accepted) {
      return;
    }

    const job = await prisma.importJob.findUniqueOrThrow({ where: { id: result.jobId } });
    const mapping = readColumnMapping(job.options);

    expect(mapping.matched.map((column) => column.key)).toContain("name_tr");
    // Tanınmayan sütun yok sayılır ve raporlanır (şartname 21.6 adım 3).
    expect(mapping.ignored).toContain("fiyat");
  });
});

describe("onaysız yazma olmaz", () => {
  it("doğrulama adımında ürün, kategori ve marka yazılmaz", async () => {
    await signIn();

    const result = await validateImportFile(
      csvFile([product({ category_tr: "Yeni Kategori", brand: "Yeni Marka" })]),
      options({ createMissingCategories: true, createMissingBrands: true }),
    );

    expect(result.accepted).toBe(true);

    // Şartname 21.6: onay öncesi hiçbir kayıt yazılmaz.
    expect(await prisma.product.count()).toBe(0);
    expect(await prisma.category.count()).toBe(0);
    expect(await prisma.brand.count()).toBe(0);

    const job = await prisma.importJob.findFirstOrThrow();
    expect(job.status).toBe("VALIDATED");
  });

  it("iptal edilen iş ürün yazmaz", async () => {
    await signIn();
    await createCategory("Tesisat");

    const result = await validateImportFile(csvFile([product()]), options());

    if (!result.accepted) {
      throw new Error("dosya kabul edilmeliydi");
    }

    await cancelImportJob(result.jobId);

    const job = await prisma.importJob.findUniqueOrThrow({ where: { id: result.jobId } });

    expect(job.status).toBe("CANCELLED");
    expect(await prisma.product.count()).toBe(0);
  });

  it("iptal edilen iş uygulanamaz", async () => {
    await signIn();
    await createCategory("Tesisat");

    const result = await validateImportFile(csvFile([product()]), options());

    if (!result.accepted) {
      throw new Error("dosya kabul edilmeliydi");
    }

    await cancelImportJob(result.jobId);

    await expect(applyImportJob(result.jobId)).rejects.toThrow("zaten sonuçlanmış");
    expect(await prisma.product.count()).toBe(0);
  });
});

describe("satır hataları", () => {
  beforeEach(async () => {
    await signIn();
    await createCategory("Tesisat");
  });

  async function rowsOf(file: File, opts: Options = options()) {
    const result = await validateImportFile(file, opts);

    if (!result.accepted) {
      throw new Error(`dosya reddedildi: ${result.rejection.reason}`);
    }

    const detail = await getImportJob(result.jobId);

    return { jobId: result.jobId, rows: detail?.job.rows ?? [], job: detail?.job };
  }

  it("bilinmeyen stok durumunu açıklar", async () => {
    const { rows } = await rowsOf(csvFile([product({ stock_status: "STOKTA" })]));

    expect(rows[0]?.status).toBe("ERROR");
    expect(rows[0]?.message).toContain("Bilinmeyen stok durumu");
  });

  it("İngilizce zorunlu içerik eksikse hata verir", async () => {
    const { rows } = await rowsOf(csvFile([product({ name_en: "" })]));

    expect(rows[0]?.status).toBe("ERROR");
    expect(rows[0]?.message).toContain("İngilizce ürün adı");
  });

  it("geçersiz boolean değerini açıklar", async () => {
    const { rows } = await rowsOf(csvFile([product({ active: "belki" })]));

    expect(rows[0]?.status).toBe("ERROR");
    expect(rows[0]?.message).toContain("Geçersiz");
  });

  it("aynı dosyada tekrar eden dış kimliği yakalar", async () => {
    const { rows } = await rowsOf(
      csvFile([product(), product({ sku: "PVC-2", name_tr: "Başka Boru" })]),
    );

    const second = rows.find((row) => row.rowNumber === 3);

    expect(second?.status).toBe("ERROR");
    expect(second?.message).toContain("dış kimlik");
  });

  it("kategori eşleşmediğinde hata verir", async () => {
    const { rows } = await rowsOf(csvFile([product({ category_tr: "Olmayan" })]));

    expect(rows[0]?.status).toBe("ERROR");
    expect(rows[0]?.message).toContain("Kategori eşleşmedi");
  });

  it("marka bulunamadığında hata verir", async () => {
    const { rows } = await rowsOf(csvFile([product({ brand: "Olmayan Marka" })]));

    expect(rows[0]?.status).toBe("ERROR");
    expect(rows[0]?.message).toContain("Marka bulunamadı");
  });

  it("alt kategori ana kategoriyle uyumsuzsa hata verir", async () => {
    const other = await createCategory("Boya");
    await createCategory("Atık Su Boruları", other);

    const { rows } = await rowsOf(csvFile([product({ subcategory_tr: "Atık Su Boruları" })]));

    expect(rows[0]?.status).toBe("ERROR");
    expect(rows[0]?.message).toContain("bağlı değil");
  });

  it("eksik kategori oluşturulacaksa uyarı verir, hata vermez", async () => {
    const { rows } = await rowsOf(
      csvFile([product({ category_tr: "Yeni Kategori" })]),
      options({ createMissingCategories: true }),
    );

    expect(rows[0]?.status).toBe("CREATE");
    expect(rows[0]?.isWarning).toBe(true);
    expect(rows[0]?.message).toContain("kategorisi oluşturulacak");
  });

  it("hatalı ve geçerli satırları birlikte sayar", async () => {
    const { job } = await rowsOf(
      csvFile([
        product(),
        product({ external_id: "URN-2", sku: "PVC-2", name_tr: "İkinci", stock_status: "YOK" }),
      ]),
    );

    expect(job?.totalRows).toBe(2);
    expect(job?.failedRows).toBe(1);
    expect(job?.successRows).toBe(1);
  });
});

describe("uygulama", () => {
  beforeEach(async () => {
    await signIn();
    await createCategory("Tesisat");
  });

  async function validateAndApply(rows: RowValues[], opts: Options = options()) {
    const result = await validateImportFile(csvFile(rows), opts);

    if (!result.accepted) {
      throw new Error(`dosya reddedildi: ${result.rejection.reason}`);
    }

    const applied = await applyImportJob(result.jobId);

    return { jobId: result.jobId, applied };
  }

  it("yeni ürünü taslak olarak oluşturur", async () => {
    const { applied, jobId } = await validateAndApply([product()]);

    expect(applied.created).toBe(1);

    const created = await prisma.product.findFirstOrThrow({ include: { translations: true } });

    expect(created.externalId).toBe("URN-1");
    expect(created.sku).toBe("PVC-1");
    expect(created.stockStatus).toBe("IN_STOCK");
    // İçe aktarılan ürünler taslak gelir; yayınlama yöneticinin kararıdır.
    expect(created.publicationStatus).toBe("DRAFT");
    expect(created.translations.find((row) => row.locale === "TR")?.name).toBe("PVC Boru");
    expect(created.translations.find((row) => row.locale === "EN")?.name).toBe("PVC Pipe");

    const job = await prisma.importJob.findUniqueOrThrow({ where: { id: jobId } });

    expect(job.status).toBe("APPLIED");
    expect(job.completedAt).not.toBeNull();

    const row = await prisma.importRowResult.findFirstOrThrow({ where: { importJobId: jobId } });
    expect(row.status).toBe("CREATED");
  });

  it("kullanım alanlarını ve teknik özellikleri yazar", async () => {
    await validateAndApply([
      product({
        usage_areas_tr: "Bina tesisatı|Altyapı",
        technical_specs: "Çap=100 mm|Uzunluk=3 m",
      }),
    ]);

    const created = await prisma.product.findFirstOrThrow({
      include: { translations: true, specifications: true },
    });

    expect(created.translations.find((row) => row.locale === "TR")?.usageAreas).toEqual([
      "Bina tesisatı",
      "Altyapı",
    ]);
    expect(created.specifications).toHaveLength(2);
    expect(created.specifications[0]?.labelTr).toBe("Çap");
  });

  it("eksik kategori ve markayı oluşturur", async () => {
    await validateAndApply(
      [product({ category_tr: "Yeni Kategori", brand: "Yeni Marka" })],
      options({ createMissingCategories: true, createMissingBrands: true }),
    );

    const category = await prisma.category.findFirstOrThrow({
      where: { translations: { some: { name: "Yeni Kategori" } } },
    });

    // Pasif kategoriye ürün bağlanamadığı için kategori aktif oluşturulur;
    // ürünler taslak geldiği için içerik kendiliğinden yayına çıkmaz.
    expect(category.isActive).toBe(true);

    const brand = await prisma.brand.findFirstOrThrow({ where: { name: "Yeni Marka" } });
    expect(brand.name).toBe("Yeni Marka");

    const created = await prisma.product.findFirstOrThrow();
    expect(created.brandId).toBe(brand.id);
    expect(created.categoryId).toBe(category.id);
  });

  it("alt kategoriyi ana kategorinin altına oluşturur", async () => {
    await validateAndApply(
      [product({ subcategory_tr: "Atık Su Boruları" })],
      options({ createMissingCategories: true }),
    );

    const child = await prisma.category.findFirstOrThrow({
      where: { translations: { some: { name: "Atık Su Boruları" } } },
    });

    expect(child.parentId).not.toBeNull();

    const created = await prisma.product.findFirstOrThrow();
    expect(created.categoryId).toBe(child.id);
  });

  it("hatalı satır diğer satırların yazılmasını engellemez", async () => {
    const { applied } = await validateAndApply([
      product(),
      product({ external_id: "URN-2", sku: "PVC-2", name_tr: "İkinci", stock_status: "YOK" }),
      product({
        external_id: "URN-3",
        sku: "PVC-3",
        name_tr: "Üçüncü",
        name_en: "Third Product",
      }),
    ]);

    expect(applied.created).toBe(2);
    expect(applied.failed).toBe(1);
    expect(await prisma.product.count()).toBe(2);
  });

  it("aynı adrese düşen ürünü hata olarak raporlar", async () => {
    // İki satır aynı İngilizce ada sahip; slug benzersizliği ürün servisinde
    // korunur ve ikinci satır hata olarak raporlanır (şartname 21.10).
    const { applied, jobId } = await validateAndApply([
      product(),
      product({ external_id: "URN-2", sku: "PVC-2", name_tr: "Başka Ad" }),
    ]);

    expect(applied.created).toBe(1);
    expect(applied.failed).toBe(1);

    const failed = await prisma.importRowResult.findFirstOrThrow({
      where: { importJobId: jobId, status: "ERROR" },
    });

    expect(failed.message).toBeTruthy();
    expect(await prisma.product.count()).toBe(1);
  });

  it("aynı iş iki kez uygulanamaz", async () => {
    const result = await validateImportFile(csvFile([product()]), options());

    if (!result.accepted) {
      throw new Error("dosya kabul edilmeliydi");
    }

    await applyImportJob(result.jobId);

    await expect(applyImportJob(result.jobId)).rejects.toThrow("zaten sonuçlanmış");
    expect(await prisma.product.count()).toBe(1);
  });
});

describe("tekrar kayıt davranışı", () => {
  beforeEach(async () => {
    await signIn();
    await createCategory("Tesisat");

    // Önce bir ürün oluşturulur, sonra aynı dosya tekrar yüklenir.
    const first = await validateImportFile(csvFile([product()]), options());

    if (!first.accepted) {
      throw new Error("ilk dosya kabul edilmeliydi");
    }

    await applyImportJob(first.jobId);
  });

  it("mevcut kaydı günceller", async () => {
    const result = await validateImportFile(
      csvFile([product({ name_tr: "PVC Boru Güncel", stock_status: "OUT_OF_STOCK" })]),
      options({ mode: "UPDATE_EXISTING" }),
    );

    if (!result.accepted) {
      throw new Error("dosya kabul edilmeliydi");
    }

    const preview = await getImportJob(result.jobId);
    expect(preview?.job.rows[0]?.status).toBe("UPDATE");

    const applied = await applyImportJob(result.jobId);

    expect(applied.updated).toBe(1);
    expect(await prisma.product.count()).toBe(1);

    const updated = await prisma.product.findFirstOrThrow({ include: { translations: true } });

    expect(updated.stockStatus).toBe("OUT_OF_STOCK");
    expect(updated.translations.find((row) => row.locale === "TR")?.name).toBe("PVC Boru Güncel");
  });

  it("tekrar kaydı atlar", async () => {
    const result = await validateImportFile(
      csvFile([product({ stock_status: "OUT_OF_STOCK" })]),
      options({ mode: "SKIP_DUPLICATES" }),
    );

    if (!result.accepted) {
      throw new Error("dosya kabul edilmeliydi");
    }

    const preview = await getImportJob(result.jobId);
    expect(preview?.job.rows[0]?.status).toBe("SKIP");

    const applied = await applyImportJob(result.jobId);

    expect(applied.skipped).toBe(1);
    expect(applied.updated).toBe(0);

    const untouched = await prisma.product.findFirstOrThrow();
    expect(untouched.stockStatus).toBe("IN_STOCK");
  });

  it("sadece yeni ürün eklenirken tekrar kaydı hata sayar", async () => {
    const result = await validateImportFile(csvFile([product()]), options({ mode: "CREATE_ONLY" }));

    if (!result.accepted) {
      throw new Error("dosya kabul edilmeliydi");
    }

    const preview = await getImportJob(result.jobId);

    expect(preview?.job.rows[0]?.status).toBe("ERROR");
    expect(preview?.job.rows[0]?.message).toContain("yalnızca yeni ürün ekler");
  });

  it("ürün kodu üzerinden de eşleşir", async () => {
    const result = await validateImportFile(
      csvFile([product({ external_id: "", name_tr: "Farklı Ad" })]),
      options({ mode: "UPDATE_EXISTING" }),
    );

    if (!result.accepted) {
      throw new Error("dosya kabul edilmeliydi");
    }

    const preview = await getImportJob(result.jobId);
    expect(preview?.job.rows[0]?.status).toBe("UPDATE");
  });

  it("ad, marka ve kategori üzerinden eşleşir", async () => {
    const result = await validateImportFile(
      csvFile([product({ external_id: "", sku: "" })]),
      options({ mode: "UPDATE_EXISTING" }),
    );

    if (!result.accepted) {
      throw new Error("dosya kabul edilmeliydi");
    }

    const preview = await getImportJob(result.jobId);
    expect(preview?.job.rows[0]?.status).toBe("UPDATE");
  });
});

describe("sonuç raporu", () => {
  it("başlık ve tüm satırları içerir", async () => {
    await signIn();
    await createCategory("Tesisat");

    const result = await validateImportFile(
      csvFile([product(), product({ external_id: "URN-2", sku: "PVC-2", stock_status: "YOK" })]),
      options(),
    );

    if (!result.accepted) {
      throw new Error("dosya kabul edilmeliydi");
    }

    const rows = await buildImportReportRows(result.jobId);

    expect(rows[0]).toEqual(["satir", "durum", "uyari", "external_id", "sku", "aciklama"]);
    expect(rows).toHaveLength(3);
    expect(rows.some((row) => row[1] === "ERROR")).toBe(true);
  });
});

describe("XLSX desteği", () => {
  it("üretilen şablonu geri okuyabilir", async () => {
    await signIn();

    const buffer = await buildTemplateXlsx();
    const file = new File([new Uint8Array(buffer)], "sablon.xlsx", {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });

    const read = await readSpreadsheet(file);

    expect(read.accepted).toBe(true);

    if (!read.accepted) {
      return;
    }

    expect(read.sheets[0]?.rows[0]).toEqual(IMPORT_COLUMNS.map((column) => column.key));
  });

  it("şablonun örnek satırı geçerli bir içe aktarma üretir", async () => {
    await signIn();
    await createCategory("Tesisat");
    await prisma.brand.create({ data: { name: "Örnek Marka", slug: "ornek-marka" } });

    const buffer = await buildTemplateXlsx();
    const file = new File([new Uint8Array(buffer)], "sablon.xlsx", {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });

    // Şablonun örnek satırı bir alt kategori içerir; eksik kategori oluşturma
    // açık olduğunda satır hatasız işlenebilir olmalıdır.
    const result = await validateImportFile(file, options({ createMissingCategories: true }));

    expect(result.accepted).toBe(true);

    if (!result.accepted) {
      return;
    }

    const preview = await getImportJob(result.jobId);

    expect(preview?.job.rows[0]?.status).toBe("CREATE");
    expect(preview?.job.failedRows).toBe(0);
  });
});

describe("dışa aktarma", () => {
  beforeEach(async () => {
    await signIn();
    await createCategory("Tesisat");

    const result = await validateImportFile(
      csvFile([
        product({ usage_areas_tr: "Bina tesisatı", technical_specs: "Çap=100 mm" }),
        product({
          external_id: "URN-2",
          sku: "PVC-2",
          name_tr: "İkinci Ürün",
          name_en: "Second Product",
          stock_status: "OUT_OF_STOCK",
        }),
      ]),
      options(),
    );

    if (!result.accepted) {
      throw new Error("dosya kabul edilmeliydi");
    }

    await applyImportJob(result.jobId);
  });

  it("içe aktarma şablonuyla aynı sütunları üretir", async () => {
    const rows = await buildExportRows({ kind: "all" });

    expect(rows[0]).toEqual(IMPORT_COLUMNS.map((column) => column.key));
    expect(rows).toHaveLength(3);
  });

  it("enum değerlerini makine okuyabilir biçimde yazar", async () => {
    const rows = await buildExportRows({ kind: "all" });
    const header = rows[0] ?? [];
    const stockIndex = header.indexOf("stock_status");
    const unitIndex = header.indexOf("sales_unit");

    expect(rows.slice(1).map((row) => row[stockIndex])).toContain("IN_STOCK");
    expect(rows.slice(1).map((row) => row[unitIndex])).toContain("PIECE");
  });

  it("Türkçe ve İngilizce alanları içerir", async () => {
    const rows = await buildExportRows({ kind: "all" });
    const flat = rows.flat();

    expect(flat).toContain("PVC Boru");
    expect(flat).toContain("PVC Pipe");
    expect(flat).toContain("Tesisat");
  });

  it("kullanım alanlarını ve teknik özellikleri geri yazar", async () => {
    const rows = await buildExportRows({ kind: "all" });
    const header = rows[0] ?? [];

    const usageIndex = header.indexOf("usage_areas_tr");
    const specIndex = header.indexOf("technical_specs");

    expect(rows.slice(1).map((row) => row[usageIndex])).toContain("Bina tesisatı");
    expect(rows.slice(1).map((row) => row[specIndex])).toContain("Çap=100 mm");
  });

  it("seçili ürünleri dışa aktarır", async () => {
    const first = await prisma.product.findFirstOrThrow({ where: { sku: "PVC-1" } });
    const rows = await buildExportRows({ kind: "selected", ids: [first.id] });

    expect(rows).toHaveLength(2);
    expect(rows[1]?.[header(rows, "sku")]).toBe("PVC-1");
  });

  it("filtrelenmiş ürünleri dışa aktarır", async () => {
    const rows = await buildExportRows({
      kind: "filtered",
      filters: {
        search: "",
        categoryId: null,
        brandId: null,
        publicationStatus: null,
        stockStatus: "OUT_OF_STOCK",
        sort: "guncel",
        page: 1,
      },
    });

    expect(rows).toHaveLength(2);
    expect(rows[1]?.[header(rows, "sku")]).toBe("PVC-2");
  });

  it("CSV çıktısı tekrar okunabilir", async () => {
    const csv = await buildExportCsv({ kind: "all" });
    const parsed = parseCsv(csv);

    expect(parsed[0]).toEqual(IMPORT_COLUMNS.map((column) => column.key));
    expect(parsed).toHaveLength(3);
  });

  it("dışa aktarılan CSV yeniden içe aktarılabilir", async () => {
    const csv = await buildExportCsv({ kind: "all" });
    const file = new File([csv], "urunler.csv", { type: "text/csv" });

    const result = await validateImportFile(file, options({ mode: "UPDATE_EXISTING" }));

    expect(result.accepted).toBe(true);

    if (!result.accepted) {
      return;
    }

    const preview = await getImportJob(result.jobId);

    // Aynı ürünler tanınır ve güncelleme olarak planlanır.
    expect(preview?.job.rows.every((row) => row.status === "UPDATE")).toBe(true);
    expect(preview?.job.failedRows).toBe(0);
  });

  it("XLSX çıktısı geri okunabilir", async () => {
    const buffer = await buildExportXlsx({ kind: "all" });
    const file = new File([new Uint8Array(buffer)], "urunler.xlsx", {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });

    const read = await readSpreadsheet(file);

    expect(read.accepted).toBe(true);
    expect(read.accepted && read.sheets[0]?.rows).toHaveLength(3);
  });
});

/** Başlık satırındaki sütunun sırasını verir. */
function header(rows: string[][], key: string): number {
  return (rows[0] ?? []).indexOf(key);
}
