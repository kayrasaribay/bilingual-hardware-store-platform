import { expect, test } from "@playwright/test";

import { expectNoHorizontalOverflow } from "./helpers";

/**
 * Halka açık site akışları (şartname 39.3 "Halka açık site", 20.5, 24.7).
 * Bu testler yalnızca okuma yapar; veri oluşturmaz.
 */

test("ana sayfadan kategoriye ve ürüne gidip WhatsApp mesajını doğrular", async ({ page }) => {
  await page.goto("/tr");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

  // Kategori bölümünden ilk kategoriye gir.
  await page.getByRole("link", { name: "Tüm Kategoriler" }).first().click();
  await page.waitForURL(/\/tr\/urunler/);

  // Katalogdan ilk ürünü aç.
  await page.getByRole("link", { name: "Detayları Gör" }).first().click();
  await page.waitForURL(/\/tr\/urunler\/[^/]+\/[^/]+/);

  const productName = (await page.getByRole("heading", { level: 1 }).innerText()).trim();
  expect(productName.length).toBeGreaterThan(0);

  // Miktar alanına değer gir (şartname 11.6).
  const quantity = page.locator("input[inputmode]").first();
  await quantity.fill("3");

  // WhatsApp bağlantısındaki mesaj ürünü ve miktarı taşımalıdır (şartname 12.2).
  const whatsappLink = page.getByRole("link", { name: "WhatsApp'tan Bilgi Al" });
  await expect(whatsappLink).toBeVisible();

  const href = await whatsappLink.getAttribute("href");
  expect(href).toContain("wa.me");

  const message = decodeURIComponent(new URL(href ?? "").searchParams.get("text") ?? "");

  expect(message).toContain(productName);
  expect(message).toContain("3");
  // Fiyat bilgisi hiçbir zaman mesaja girmez (şartname 3.3).
  expect(message.toLowerCase()).not.toContain("fiyat:");
});

test("TR ve EN arasında dil değiştirince aynı sayfada kalır", async ({ page }) => {
  await page.goto("/tr/urunler");
  await page.getByRole("link", { name: "Detayları Gör" }).first().click();
  await page.waitForURL(/\/tr\/urunler\/[^/]+\/[^/]+/);

  const turkishUrl = new URL(page.url()).pathname;

  // Dil değiştirici aynı ürünün İngilizce sayfasına gitmelidir (şartname 20.5).
  // Bağlantının erişilebilir adı `aria-label`'dır; `hreflang` ile seçilir.
  await page.locator('a[hreflang="en"]').first().click();
  await page.waitForURL(/\/en\/products\/[^/]+\/[^/]+/);

  const englishUrl = new URL(page.url()).pathname;

  expect(englishUrl).not.toBe(turkishUrl);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

  // İngilizce sayfada Türkçe sistem metni bulunmamalıdır (şartname 40.4).
  const body = await page.locator("body").innerText();
  expect(body).not.toContain("Detayları Gör");
  expect(body).not.toContain("Stok durumu");
});

test("canonical ve hreflang bağlantıları üretilir", async ({ page }) => {
  await page.goto("/tr/urunler");

  await expect(page.locator('link[rel="canonical"]')).toHaveCount(1);
  await expect(page.locator('link[rel="alternate"][hreflang="en"]')).toHaveCount(1);
  await expect(page.locator('link[rel="alternate"][hreflang="x-default"]')).toHaveCount(1);
});

test("eski adres yeni adrese kalıcı olarak yönlenir", async ({ request, baseURL }) => {
  // Dahili klasör adı herkese açık adrese taşınır (şartname 7.2).
  const response = await request.get(`${baseURL}/tr/catalog`, { maxRedirects: 0 });

  expect([301, 308]).toContain(response.status());
  expect(response.headers().location).toContain("/tr/urunler");
});

test("olmayan sayfa dile uygun 404 gösterir", async ({ page }) => {
  const turkish = await page.goto("/tr/urunler/olmayan-kategori/olmayan-urun");
  expect(turkish?.status()).toBe(404);
  await expect(page.getByText("Sayfa bulunamadı")).toBeVisible();

  const english = await page.goto("/en/products/missing-category/missing-product");
  expect(english?.status()).toBe(404);
  // İngilizce adreste İngilizce hata sayfası gösterilir (şartname 32.2).
  await expect(page.getByText("Page not found")).toBeVisible();
});

test("sitemap ve robots yanıt verir", async ({ request, baseURL }) => {
  const sitemap = await request.get(`${baseURL}/sitemap.xml`);
  expect(sitemap.status()).toBe(200);
  expect(await sitemap.text()).toContain("<urlset");

  const robots = await request.get(`${baseURL}/robots.txt`);
  expect(robots.status()).toBe(200);
  expect(await robots.text()).toContain("User-Agent");
});

test.describe("mobil görünüm", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test("375px genişlikte yatay taşma olmaz", async ({ page }) => {
    for (const path of ["/tr", "/tr/urunler", "/tr/iletisim", "/tr/toplu-alim"]) {
      await page.goto(path);
      await page.waitForLoadState("networkidle");
      await expectNoHorizontalOverflow(page);
    }
  });
});
