import "dotenv/config";

import { defineConfig, devices } from "@playwright/test";

/**
 * Uçtan uca test yapılandırması (şartname 39.3, 39.4).
 *
 * Testler geliştirme sunucusuna karşı çalışır ve `E2E_DATABASE_URL`
 * tanımlıysa ayrı bir veritabanı kullanır; böylece geliştirme verisi
 * bozulmaz. Tanımlı değilse `TEST_DATABASE_URL` kullanılır.
 *
 * Tarayıcı kapsamı: masaüstü Chromium, Firefox, WebKit ve bir mobil profil
 * (şartname 39.4). Yerelde yalnızca Chromium kurulu olabilir; diğer projeler
 * `--project` ile seçilerek çalıştırılır (bkz. README).
 */
const PORT = Number(process.env.E2E_PORT ?? 3210);
const BASE_URL = `http://127.0.0.1:${PORT}`;

/**
 * Testler ayrı bir veritabanına bağlanır; geliştirme verisi bozulmaz.
 * `npm run e2e:setup` bu veritabanını hazırlar.
 */
const DATABASE_URL = process.env.E2E_DATABASE_URL ?? process.env.TEST_DATABASE_URL;

if (!DATABASE_URL) {
  throw new Error(
    "E2E_DATABASE_URL tanımlı değil. .env dosyasına ekleyip `npm run e2e:setup` çalıştırın.",
  );
}

export default defineConfig({
  testDir: "./tests/e2e",
  // Testler aynı veritabanına yazdığı için sırayla çalışır.
  fullyParallel: false,
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : [["list"]],

  use: {
    baseURL: BASE_URL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    locale: "tr-TR",
  },

  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "firefox", use: { ...devices["Desktop Firefox"] } },
    { name: "webkit", use: { ...devices["Desktop Safari"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],

  webServer: {
    /**
     * Testler üretim derlemesine karşı çalışır.
     *
     * Geliştirme sunucusu akış ve hata sınırlarını farklı ele alır (örneğin
     * 404 gövdesi geç gelir); yayına çıkacak davranışı doğrulamak için
     * `build` + `start` kullanılır.
     */
    command: `npm run build && npx next start --port ${PORT}`,
    url: BASE_URL,
    reuseExistingServer: !process.env.CI,
    timeout: 240_000,
    env: {
      // Bildirimler bellekte tutulur; test sırasında dışarıya e-posta gitmez.
      EMAIL_PROVIDER: "memory",
      DATABASE_URL,
    },
  },
});
