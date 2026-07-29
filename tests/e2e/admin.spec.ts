import { expect, test } from "@playwright/test";

import { expectNoHorizontalOverflow, signIn, uniqueSuffix } from "./helpers";

/**
 * Yönetim paneli akışları (şartname 39.3 "Yönetim paneli", 18.4, 27.3).
 *
 * Oluşturulan ürünler test sonunda arşivlenir; katalog seed durumuna döner.
 */

test("yetkisiz kullanıcı panele ve indirme uçlarına erişemez", async ({
  page,
  request,
  baseURL,
}) => {
  // Sayfalar giriş ekranına yönlendirilir (şartname 27.3).
  for (const path of ["/admin", "/admin/products", "/admin/requests", "/admin/audit-logs"]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/admin\/login/);
  }

  // İndirme ve veri uçları yönlendirmek yerine 403 döndürür (şartname 29.4).
  for (const path of [
    "/api/admin/import-template?format=csv",
    "/api/admin/products/export?bicim=csv",
    "/api/admin/inquiries/export",
  ]) {
    const response = await request.get(`${baseURL}${path}`, { maxRedirects: 0 });

    expect(response.status(), path).toBe(403);

    const body = (await response.json()) as { code: string };
    expect(body.code).toBe("FORBIDDEN");
  }
});

test("giriş yapıp ürün oluşturur, yayınlama doğrulamasını görür ve yayınlar", async ({ page }) => {
  const suffix = uniqueSuffix();
  const nameTr = `E2E Ürün ${suffix}`;
  const nameEn = `E2E Product ${suffix}`;

  await signIn(page);

  await page.goto("/admin/products/new");
  await expect(page.getByRole("heading", { name: "Yeni Ürün" })).toBeVisible();

  await page.fill("input[name=nameTr]", nameTr);
  await page.fill("input[name=nameEn]", nameEn);
  await page.fill("textarea[name=shortDescriptionTr]", "E2E kısa açıklama.");
  // İngilizce kısa açıklama bilinçli olarak boş bırakılır (şartname 39.3).
  await page.selectOption("select[name=categoryId]", { index: 1 });
  await page.selectOption("select[name=publicationStatus]", "PUBLISHED");

  await page.click("button:has-text('Ürünü oluştur')");

  // Zorunlu İngilizce içerik eksikken yayınlamaya izin verilmez (şartname 18.4).
  const alert = page.locator("form p[role=alert]").first();
  await expect(alert).toBeVisible({ timeout: 30_000 });
  await expect(alert).toContainText("İngilizce");

  // Girilen değerler korunur (şartname 41.2).
  await expect(page.locator("input[name=nameTr]")).toHaveValue(nameTr);

  // Eksik alan tamamlanınca yayınlanabilir.
  await page.fill("textarea[name=shortDescriptionEn]", "E2E short description.");
  await page.click("button:has-text('Ürünü oluştur')");
  await page.waitForURL(/\/admin\/products(\?|$)/, { timeout: 30_000 });

  await page.goto(`/admin/products?arama=${encodeURIComponent(nameTr)}`);
  const row = page.locator("table tbody tr", { hasText: nameTr });

  await expect(row).toHaveCount(1);
  await expect(row).toContainText("Yayında");

  // Ürün halka açık sayfada görünür (şartname 39.3).
  await page.goto(`/tr/urunler?arama=${encodeURIComponent(nameTr)}`);
  await expect(page.getByText(nameTr).first()).toBeVisible();

  // Temizlik: ürün arşivlenir ve katalogdan çıkar.
  await page.goto(`/admin/products?arama=${encodeURIComponent(nameTr)}`);
  await page
    .locator("table tbody tr", { hasText: nameTr })
    .getByRole("button", { name: "Arşivle" })
    .click();
  await page.getByRole("button", { name: "Arşive taşı" }).click();
  await page.waitForURL(/sonuc=arsivlendi/, { timeout: 30_000 });
});

test("işlem kayıtları panelde listelenir", async ({ page }) => {
  await signIn(page);
  await page.goto("/admin/audit-logs");

  await expect(page.getByRole("heading", { name: "İşlem Kayıtları" })).toBeVisible();
  // Giriş işlemi kaydedilmiş olmalıdır (şartname 27.7).
  await expect(page.locator("table tbody")).toContainText("Giriş yapıldı");
});

test.describe("panel mobil görünümü", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test("375px genişlikte yatay taşma olmaz", async ({ page }) => {
    await signIn(page);

    for (const path of ["/admin", "/admin/products", "/admin/requests", "/admin/import"]) {
      await page.goto(path);
      await page.waitForLoadState("networkidle");
      await expectNoHorizontalOverflow(page);
    }
  });
});
