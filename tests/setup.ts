import "dotenv/config";

/**
 * Test ortamı hazırlığı.
 *
 * Uygulama kodu `DATABASE_URL` değişkenini okur. Testlerin geliştirme
 * veritabanını bozmaması için bu değer, testler başlamadan önce
 * `TEST_DATABASE_URL` ile değiştirilir.
 */
const testDatabaseUrl = process.env.TEST_DATABASE_URL;

if (!testDatabaseUrl) {
  throw new Error(
    "TEST_DATABASE_URL tanımlı değil. .env dosyasına test veritabanı adresini ekleyin " +
      "(bkz. .env.example).",
  );
}

if (testDatabaseUrl === process.env.DATABASE_URL) {
  throw new Error("TEST_DATABASE_URL, DATABASE_URL ile aynı olamaz. Ayrı bir veritabanı kullanın.");
}

process.env.DATABASE_URL = testDatabaseUrl;
