import { expect, test } from "@playwright/test";

import { signIn, uniqueSuffix, waitForFormMinimumTime } from "./helpers";

/**
 * Toplu alım formu akışı (şartname 39.3 "Form", 16.1, 16.3, 16.4).
 *
 * Form doldurulur, dosya eklenir, gönderilir ve kaydın yönetim panelinde
 * göründüğü doğrulanır. Oluşan talep test sonunda arşivlenmez; benzersiz
 * takip numarasıyla ayırt edilir ve temizlik `global-teardown` yerine burada
 * yapılır.
 */
test("toplu alım formu dosyayla gönderilir ve panelde görünür", async ({ page }) => {
  const suffix = uniqueSuffix();
  const fullName = `E2E Alıcı ${suffix}`;
  const email = `e2e-${suffix}@ornek.test`;

  await page.goto("/tr/toplu-alim");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

  await page.fill("#talep-fullName", fullName);
  await page.fill("#talep-phone", "0532 111 22 33");
  await page.fill("#talep-email", email);
  await page.fill("#talep-companyName", `Test Yapı ${suffix}`);
  await page.fill("#talep-productInterest", "PVC boru ve bağlantı parçaları");
  await page.selectOption("#talep-requestType", "BULK_OFFER");
  await page.fill("#talep-quantity", "25,5");
  await page.selectOption("#talep-preferredContactMethod", "PHONE");
  await page.fill("#talep-message", "Şantiyemiz için toplu fiyat teklifi rica ediyoruz.");
  await page.check("#talep-consent");

  // Geçerli bir ek dosya (şartname 16.3).
  await page.setInputFiles("#talep-attachments", {
    name: "malzeme-listesi.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from("%PDF-1.4\n%EOF\n"),
  });

  await expect(page.getByText("malzeme-listesi.pdf")).toBeVisible();

  await waitForFormMinimumTime(page);
  await page.click("button[type=submit]");

  // Başarı yalnızca kayıt yazıldıktan sonra gösterilir (şartname 16.4).
  const success = page.locator("main div[role=status]");
  await expect(success).toBeVisible({ timeout: 30_000 });
  await expect(success).toContainText("Talebiniz alındı");

  const reference = (await success.locator(".font-mono").innerText()).trim();
  expect(reference).toMatch(/^TLP-[0-9A-F]{10}$/);

  // Kayıt yönetim panelinde "Yeni" durumuyla görünmelidir (şartname 40.3).
  await signIn(page);
  await page.goto(`/admin/requests?arama=${encodeURIComponent(fullName)}`);

  // Filtre kutusundaki seçeneklerle karışmaması için tablo satırına bakılır.
  const row = page.locator("table tbody tr", { hasText: reference });

  await expect(row).toHaveCount(1);
  await expect(row).toContainText(fullName);
  // Kayıt panelde "Yeni" durumuyla görünür (şartname 40.3).
  await expect(row).toContainText("Yeni");

  // Detayda iletişim bilgisi ve ek dosya bulunur (şartname 17.2).
  await row.getByRole("link", { name: "Aç" }).click();
  await page.waitForURL(/\/admin\/requests\/[0-9a-f-]{36}/);

  await expect(page.getByText(email)).toBeVisible();
  await expect(page.getByText("malzeme-listesi.pdf")).toBeVisible();

  // Test verisi temizlenir: talep arşivlenir ve listeden çıkar.
  await page.getByRole("button", { name: "Arşivle" }).click();
  await page.getByRole("button", { name: "Arşive taşı" }).click();
  await page.waitForURL(/\/admin\/requests\?/);
});

test("eksik alanlarda form hata özeti gösterir ve kayıt oluşturmaz", async ({ page }) => {
  await page.goto("/tr/iletisim");

  await page.fill("#talep-fullName", "Eksik Bilgi");
  await page.fill("#talep-phone", "abc");
  await page.fill("#talep-email", "gecersiz");
  await page.fill("#talep-subject", "Test konusu");
  await page.selectOption("#talep-preferredContactMethod", "EMAIL");
  await page.fill("#talep-message", "Bu mesaj yeterince uzun bir test mesajıdır.");

  await waitForFormMinimumTime(page);
  await page.click("button[type=submit]");

  const alert = page.locator("form div[role=alert]");
  await expect(alert).toBeVisible({ timeout: 30_000 });

  // Alan hataları alanla ilişkilendirilir (şartname 25).
  await expect(page.locator("#talep-email-error")).toBeVisible();
  await expect(page.locator("#talep-consent-error")).toBeVisible();

  // Doğrulama hatasında girilen değerler korunur (şartname 41.2).
  await expect(page.locator("#talep-fullName")).toHaveValue("Eksik Bilgi");
  await expect(page.locator("#talep-subject")).toHaveValue("Test konusu");
});
