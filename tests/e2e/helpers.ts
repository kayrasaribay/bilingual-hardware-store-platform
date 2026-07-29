import { expect, type Page } from "@playwright/test";

/**
 * Uçtan uca testlerin ortak yardımcıları (şartname 39.3).
 *
 * Testler birbirinden bağımsızdır: her test kendi verisini benzersiz bir
 * önekle üretir ve sonunda temizler.
 */

/** `scripts/e2e-setup.ts` tarafından oluşturulan test yöneticisi. */
export const E2E_ADMIN = {
  username: "e2e-yonetici",
  password: "E2eTest-Parola-2026!",
};

/** Aynı anda çalışan veya arka arkaya çalışan testlerin çakışmaması için. */
export function uniqueSuffix(): string {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

/** Yönetim paneline giriş yapar. */
export async function signIn(page: Page): Promise<void> {
  await page.goto("/admin/login");
  await page.fill("input[name=identifier]", E2E_ADMIN.username);
  await page.fill("input[name=password]", E2E_ADMIN.password);
  await page.click("button[type=submit]");
  await page.waitForURL(/\/admin(\?|$)/, { timeout: 30_000 });
}

/** Sayfanın yatay taşma yapmadığını doğrular (şartname 6.4). */
export async function expectNoHorizontalOverflow(page: Page): Promise<void> {
  const measurement = await page.evaluate(() => ({
    document: document.documentElement.scrollWidth,
    window: window.innerWidth,
  }));

  expect(
    measurement.document,
    `yatay taşma: ${measurement.document}px > ${measurement.window}px`,
  ).toBeLessThanOrEqual(measurement.window + 1);
}

/**
 * Spam koruması en kısa doldurma süresi ister (şartname 16.5); otomasyon
 * formu insandan hızlı doldurduğu için gönderimden önce beklenir.
 */
export async function waitForFormMinimumTime(page: Page): Promise<void> {
  await page.waitForTimeout(3600);
}
