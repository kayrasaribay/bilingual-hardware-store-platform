import { createHash, randomBytes } from "node:crypto";

import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * Ayar servisi entegrasyon testleri.
 *
 * `next/headers` ve `next/navigation` istek bağlamı gerektirdiği için taklit
 * edilir; böylece yetkili ve yetkisiz durumlar gerçek veritabanına karşı
 * doğrulanabilir.
 */

/** Testin kontrol ettiği oturum çerezi değeri. */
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
const { getSiteSettings, getSiteSettingsView, updateSiteSettings } =
  await import("@/server/settings/service");

async function createAdminWithSession() {
  const admin = await prisma.adminUser.create({
    data: {
      fullName: "Test Yöneticisi",
      username: `test-${randomBytes(4).toString("hex")}`,
      email: `test-${randomBytes(4).toString("hex")}@ornek.test`,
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

  return { admin, token };
}

beforeEach(async () => {
  sessionCookie.value = undefined;
  await prisma.siteSettingsTranslation.deleteMany();
  await prisma.siteSettings.deleteMany();
  await prisma.adminSession.deleteMany();
  await prisma.adminUser.deleteMany();
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("getSiteSettings", () => {
  it("kayıt yoksa iki dilli tek kayıt oluşturur", async () => {
    const settings = await getSiteSettings();

    expect(settings.translations).toHaveLength(2);
    expect(settings.translations.map((t) => t.locale).sort()).toEqual(["EN", "TR"]);
    expect(await prisma.siteSettings.count()).toBe(1);
  });

  it("ikinci çağrıda yeni kayıt oluşturmaz", async () => {
    const first = await getSiteSettings();
    const second = await getSiteSettings();

    expect(second.id).toBe(first.id);
    expect(await prisma.siteSettings.count()).toBe(1);
  });

  it("eksik dil satırını tamamlar", async () => {
    const created = await getSiteSettings();
    await prisma.siteSettingsTranslation.deleteMany({
      where: { siteSettingsId: created.id, locale: "EN" },
    });

    const repaired = await getSiteSettings();

    expect(repaired.translations).toHaveLength(2);
  });
});

describe("getSiteSettingsView", () => {
  it("çalışma saatlerini ve dil kayıtlarını çözümlenmiş verir", async () => {
    const view = await getSiteSettingsView();

    expect(Object.keys(view.openingHours)).toHaveLength(7);
    expect(view.tr.locale).toBe("TR");
    expect(view.en.locale).toBe("EN");
    expect(view.socialLinks.other).toEqual([]);
  });

  it("bozuk çalışma saati verisini varsayılana düşürür", async () => {
    const settings = await getSiteSettings();
    await prisma.siteSettings.update({
      where: { id: settings.id },
      data: { openingHours: { bozuk: true } },
    });

    const view = await getSiteSettingsView();

    expect(Object.keys(view.openingHours)).toHaveLength(7);
    expect(view.openingHours.monday?.isClosed).toBe(true);
  });
});

describe("updateSiteSettings yetkilendirmesi", () => {
  it("oturum yoksa güncellemeyi reddeder ve veriyi değiştirmez", async () => {
    await getSiteSettings();

    await expect(
      updateSiteSettings({ settings: { companyName: "Yetkisiz Deneme" } }),
    ).rejects.toThrow("REDIRECT:/admin/login");

    const after = await prisma.siteSettings.findFirstOrThrow();
    expect(after.companyName).toBe("");
  });

  it("geçersiz oturum jetonuyla güncellemeyi reddeder", async () => {
    await getSiteSettings();
    sessionCookie.value = "gecersiz-jeton";

    await expect(updateSiteSettings({ settings: { companyName: "Sahte Jeton" } })).rejects.toThrow(
      "REDIRECT:/admin/login",
    );

    expect((await prisma.siteSettings.findFirstOrThrow()).companyName).toBe("");
  });

  it("süresi dolmuş oturumu reddeder", async () => {
    await getSiteSettings();
    const { admin, token } = await createAdminWithSession();
    await prisma.adminSession.updateMany({
      where: { adminUserId: admin.id },
      data: { expiresAt: new Date(Date.now() - 1000) },
    });
    sessionCookie.value = token;

    await expect(
      updateSiteSettings({ settings: { companyName: "Süresi Dolmuş" } }),
    ).rejects.toThrow("REDIRECT:/admin/login");
  });

  it("pasif yöneticinin oturumunu reddeder", async () => {
    await getSiteSettings();
    const { admin, token } = await createAdminWithSession();
    await prisma.adminUser.update({ where: { id: admin.id }, data: { isActive: false } });
    sessionCookie.value = token;

    await expect(updateSiteSettings({ settings: { companyName: "Pasif" } })).rejects.toThrow(
      "REDIRECT:/admin/login",
    );
  });
});

describe("updateSiteSettings güncelleme davranışı", () => {
  it("yetkili yönetici ayarları ve her iki dili günceller", async () => {
    await getSiteSettings();
    const { token } = await createAdminWithSession();
    sessionCookie.value = token;

    await updateSiteSettings({
      settings: {
        companyName: "Test Marketi",
        phone: "+90 000 000 00 00",
        taxInfo: "Örnek VD - 1234567890",
        businessType: "HardwareStore",
      },
      tr: { shortDescription: "TR tanıtım" },
      en: { shortDescription: "EN intro" },
    });

    const view = await getSiteSettingsView();

    expect(view.settings.companyName).toBe("Test Marketi");
    expect(view.settings.taxInfo).toBe("Örnek VD - 1234567890");
    expect(view.settings.businessType).toBe("HardwareStore");
    expect(view.tr.shortDescription).toBe("TR tanıtım");
    expect(view.en.shortDescription).toBe("EN intro");
  });

  it("yalnızca verilen alanları değiştirir", async () => {
    await getSiteSettings();
    const { token } = await createAdminWithSession();
    sessionCookie.value = token;

    await updateSiteSettings({ settings: { companyName: "İlk Ad", phone: "+90 111" } });
    await updateSiteSettings({ tr: { shortDescription: "Sadece TR" } });

    const view = await getSiteSettingsView();

    expect(view.settings.companyName).toBe("İlk Ad");
    expect(view.settings.phone).toBe("+90 111");
    expect(view.tr.shortDescription).toBe("Sadece TR");
  });

  it("çalışma saatlerini kaydeder ve geri okur", async () => {
    await getSiteSettings();
    const { token } = await createAdminWithSession();
    sessionCookie.value = token;

    const { createDefaultOpeningHours } = await import("@/server/settings/opening-hours");
    const hours = {
      ...createDefaultOpeningHours(),
      monday: { isClosed: false, open: "08:30", close: "19:00", breakStart: null, breakEnd: null },
    };

    await updateSiteSettings({ settings: { openingHours: hours } });

    expect((await getSiteSettingsView()).openingHours.monday?.open).toBe("08:30");
  });
});
