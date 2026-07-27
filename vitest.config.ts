import { fileURLToPath } from "node:url";

import { defineConfig } from "vitest/config";

/**
 * Testler ayrı bir veritabanına bağlanır (TEST_DATABASE_URL).
 * Böylece geliştirme verisi test çalıştırmalarından etkilenmez.
 */
export default defineConfig({
  test: {
    environment: "node",
    globals: false,
    setupFiles: ["./tests/setup.ts"],
    include: ["tests/**/*.test.ts"],
    // Entegrasyon testleri aynı veritabanı satırlarına dokunduğu için
    // dosyalar sırayla çalıştırılır.
    fileParallelism: false,
  },
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
});
