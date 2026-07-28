import "dotenv/config";

import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "../src/generated/prisma/client";

/**
 * Geliştirme ortamı için örnek veri (şartname 37.2).
 *
 * Buradaki değerler yalnızca yer tutucudur; gerçek işletme bilgisi içermez ve
 * üretimde çalıştırılmaz. Yönetici hesabı bilinçli olarak oluşturulmaz;
 * ilk yönetici Aşama 3'teki güvenli kurulum komutuyla eklenecektir.
 */

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL tanımlı değil. .env dosyasını kontrol edin.");
}

if (process.env.NODE_ENV === "production") {
  throw new Error("Örnek veri üretim ortamında yüklenemez.");
}

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

/** Var olan örnek kayıtları temizler, böylece seed tekrar çalıştırılabilir. */
async function clearExistingData() {
  await prisma.inquiryStatusHistory.deleteMany();
  await prisma.inquiryInternalNote.deleteMany();
  await prisma.inquiryAttachment.deleteMany();
  await prisma.inquiry.deleteMany();
  await prisma.inquirySubmissionAttempt.deleteMany();
  await prisma.productSpecification.deleteMany();
  await prisma.productImage.deleteMany();
  await prisma.productTranslation.deleteMany();
  await prisma.product.deleteMany();
  await prisma.brandTranslation.deleteMany();
  await prisma.brand.deleteMany();
  await prisma.categoryTranslation.deleteMany();
  await prisma.category.deleteMany();
  await prisma.siteSettingsTranslation.deleteMany();
  await prisma.siteSettings.deleteMany();
}

async function createSiteSettings() {
  await prisma.siteSettings.create({
    data: {
      companyName: "Örnek Yapı Market",
      companyShortName: "Örnek",
      phone: "+90 000 000 00 00",
      whatsappNumber: "+90 000 000 00 00",
      email: "ornek@ornekalanadi.test",
      notificationEmails: ["ornek@ornekalanadi.test"],
      address: "Örnek Mahallesi, Örnek Caddesi No: 1",
      primaryLocation: "Örnek İlçe",
      serviceAreas: ["Örnek İlçe", "Komşu İlçe"],
      openingHours: {
        monday: { open: "08:30", close: "19:00", isClosed: false },
        tuesday: { open: "08:30", close: "19:00", isClosed: false },
        wednesday: { open: "08:30", close: "19:00", isClosed: false },
        thursday: { open: "08:30", close: "19:00", isClosed: false },
        friday: { open: "08:30", close: "19:00", isClosed: false },
        saturday: { open: "09:00", close: "18:00", isClosed: false },
        sunday: { open: null, close: null, isClosed: true },
      },
      translations: {
        create: [
          {
            locale: "TR",
            shortDescription: "Örnek yapı market tanıtım metni.",
            heroTitle: "Aradığınız yapı malzemesi burada",
            heroDescription: "Ürünleri inceleyin, stok ve bilgi için bize ulaşın.",
            heroPrimaryButtonText: "Ürünleri İncele",
            heroSecondaryButtonText: "WhatsApp'tan Ulaş",
            defaultSeoTitle: "Yapı Market Ürün Kataloğu",
            defaultSeoDescription: "Yapı malzemeleri ürün kataloğu ve iletişim bilgileri.",
          },
          {
            locale: "EN",
            shortDescription: "Sample hardware store introduction text.",
            heroTitle: "The building material you need is here",
            heroDescription: "Browse the products and contact us for stock and details.",
            heroPrimaryButtonText: "Browse Products",
            heroSecondaryButtonText: "Reach Us on WhatsApp",
            defaultSeoTitle: "Hardware Store Product Catalogue",
            defaultSeoDescription: "Building material catalogue and contact information.",
          },
        ],
      },
    },
  });
}

/** Ana kategori ve altındaki alt kategoriyi birlikte oluşturur. */
async function createCategoryWithChild(input: {
  sortOrder: number;
  parent: { nameTr: string; slugTr: string; nameEn: string; slugEn: string };
  child: { nameTr: string; slugTr: string; nameEn: string; slugEn: string };
}) {
  const parent = await prisma.category.create({
    data: {
      sortOrder: input.sortOrder,
      showOnHome: true,
      translations: {
        create: [
          { locale: "TR", name: input.parent.nameTr, slug: input.parent.slugTr },
          { locale: "EN", name: input.parent.nameEn, slug: input.parent.slugEn },
        ],
      },
    },
  });

  const child = await prisma.category.create({
    data: {
      parentId: parent.id,
      sortOrder: 1,
      translations: {
        create: [
          { locale: "TR", name: input.child.nameTr, slug: input.child.slugTr },
          { locale: "EN", name: input.child.nameEn, slug: input.child.slugEn },
        ],
      },
    },
  });

  return { parent, child };
}

async function main() {
  await clearExistingData();
  await createSiteSettings();

  const plumbing = await createCategoryWithChild({
    sortOrder: 1,
    parent: { nameTr: "Tesisat", slugTr: "tesisat", nameEn: "Plumbing", slugEn: "plumbing" },
    child: {
      nameTr: "PVC Borular",
      slugTr: "pvc-borular",
      nameEn: "PVC Pipes",
      slugEn: "pvc-pipes",
    },
  });

  const paint = await createCategoryWithChild({
    sortOrder: 2,
    parent: { nameTr: "Boya", slugTr: "boya", nameEn: "Paint", slugEn: "paint" },
    child: {
      nameTr: "İç Cephe Boyaları",
      slugTr: "ic-cephe-boyalari",
      nameEn: "Interior Paints",
      slugEn: "interior-paints",
    },
  });

  const sampleBrand = await prisma.brand.create({
    data: {
      name: "Örnek Marka",
      slug: "ornek-marka",
      sortOrder: 1,
      translations: {
        create: [
          { locale: "TR", description: "Örnek marka açıklaması." },
          { locale: "EN", description: "Sample brand description." },
        ],
      },
    },
  });

  await prisma.brand.create({
    data: {
      name: "İkinci Marka",
      slug: "ikinci-marka",
      sortOrder: 2,
      translations: {
        create: [
          { locale: "TR", description: "İkinci örnek marka açıklaması." },
          { locale: "EN", description: "Second sample brand description." },
        ],
      },
    },
  });

  await prisma.product.create({
    data: {
      externalId: "URN-0001",
      sku: "PVC-50-3M",
      categoryId: plumbing.child.id,
      brandId: sampleBrand.id,
      stockStatus: "IN_STOCK",
      salesUnit: "PIECE",
      isFeatured: true,
      publicationStatus: "PUBLISHED",
      publishedAt: new Date(),
      translations: {
        create: [
          {
            locale: "TR",
            name: "50 mm PVC Atık Su Borusu",
            slug: "50-mm-pvc-atik-su-borusu",
            shortDescription: "Atık su tesisatlarında kullanıma uygun PVC boru.",
            usageAreas: ["Bina içi atık su hatları", "Bahçe drenajı"],
          },
          {
            locale: "EN",
            name: "50 mm PVC Waste Pipe",
            slug: "50-mm-pvc-waste-pipe",
            shortDescription: "PVC pipe suitable for wastewater installations.",
            usageAreas: ["Indoor wastewater lines", "Garden drainage"],
          },
        ],
      },
      specifications: {
        create: [
          { labelTr: "Çap", labelEn: "Diameter", valueTr: "50 mm", valueEn: "50 mm", sortOrder: 1 },
          { labelTr: "Malzeme", labelEn: "Material", valueTr: "PVC", valueEn: "PVC", sortOrder: 2 },
          {
            labelTr: "Uzunluk",
            labelEn: "Length",
            valueTr: "3 metre",
            valueEn: "3 meters",
            sortOrder: 3,
          },
        ],
      },
    },
  });

  await prisma.product.create({
    data: {
      sku: "BOYA-IC-15L",
      categoryId: paint.child.id,
      brandId: sampleBrand.id,
      stockStatus: "LIMITED_STOCK",
      salesUnit: "BOX",
      publicationStatus: "PUBLISHED",
      publishedAt: new Date(),
      translations: {
        create: [
          {
            locale: "TR",
            name: "İç Cephe Silikonlu Boya 15 L",
            slug: "ic-cephe-silikonlu-boya-15-l",
            shortDescription: "İç mekân duvarları için silinebilir boya.",
          },
          {
            locale: "EN",
            name: "Interior Silicone Paint 15 L",
            slug: "interior-silicone-paint-15-l",
            shortDescription: "Washable paint for interior walls.",
          },
        ],
      },
    },
  });

  await prisma.product.create({
    data: {
      categoryId: paint.parent.id,
      stockStatus: "CONTACT_US",
      salesUnit: "OTHER",
      customUnitTr: "Set",
      customUnitEn: "Set",
      publicationStatus: "DRAFT",
      translations: {
        create: [
          {
            locale: "TR",
            name: "Boya Uygulama Seti",
            slug: "boya-uygulama-seti",
            shortDescription: "Rulo, fırça ve tava içeren taslak ürün kaydı.",
          },
          {
            locale: "EN",
            name: "Paint Application Set",
            slug: "paint-application-set",
            shortDescription: "Draft product record including roller, brush and tray.",
          },
        ],
      },
    },
  });

  await prisma.inquiry.create({
    data: {
      referenceNumber: "TLP-000001",
      type: "BULK_PURCHASE",
      status: "NEW",
      fullName: "Örnek Müşteri",
      phone: "+90 000 000 00 01",
      email: "musteri@ornekalanadi.test",
      companyName: "Örnek İnşaat",
      productInterest: "PVC atık su borusu",
      requestType: "BULK_OFFER",
      quantity: 120,
      preferredContactMethod: "WHATSAPP",
      message: "Toplu alım için fiyat ve teslim süresi bilgisi rica ediyorum.",
      locale: "TR",
      consentAcceptedAt: new Date(),
    },
  });

  await prisma.inquiry.create({
    data: {
      referenceNumber: "TLP-000002",
      type: "GENERAL_CONTACT",
      status: "IN_PROGRESS",
      fullName: "Sample Customer",
      phone: "+90 000 000 00 02",
      email: "customer@ornekalanadi.test",
      subject: "Product availability",
      preferredContactMethod: "EMAIL",
      message: "Could you tell me whether interior paint is currently available?",
      locale: "EN",
      consentAcceptedAt: new Date(),
      statusHistory: {
        create: [{ fromStatus: "NEW", toStatus: "IN_PROGRESS", note: "Örnek durum değişikliği." }],
      },
    },
  });

  console.log("Örnek veriler yüklendi.");
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
