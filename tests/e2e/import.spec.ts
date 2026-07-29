import { expect, test } from "@playwright/test";

import { signIn, uniqueSuffix } from "./helpers";

/**
 * İçe aktarma akışı (şartname 39.3 "İçe aktarma", 21.6, 21.9).
 *
 * Dosya yüklenir, hatalı satır önizlemede açıklanır, onaydan önce hiçbir ürün
 * yazılmadığı doğrulanır, onaylanır ve tekrar yüklemede tekrar kayıt davranışı
 * kontrol edilir. Oluşan ürünler test sonunda arşivlenir.
 */
const HEADER = [
  "external_id",
  "sku",
  "name_tr",
  "name_en",
  "category_tr",
  "short_description_tr",
  "short_description_en",
  "stock_status",
  "sales_unit",
].join(",");

/** Tarayıcının oturum çerezini kullanarak metin yanıtı okur. */
async function fetchAsUser(page: import("@playwright/test").Page, path: string): Promise<string> {
  return page.evaluate(async (target) => {
    const response = await fetch(target, { credentials: "same-origin" });

    return `${response.status}::${await response.text()}`;
  }, path);
}

function csv(rows: string[][]): Buffer {
  const body = rows.map((row) => row.map((cell) => `"${cell}"`).join(",")).join("\r\n");

  return Buffer.from(`${HEADER}\r\n${body}\r\n`, "utf8");
}

test("içe aktarma önizlemesi hataları açıklar ve onay sonrası ürünleri yazar", async ({ page }) => {
  const suffix = uniqueSuffix();
  const validName = `E2E İçe Aktarım ${suffix}`;

  await signIn(page);

  // Var olan bir kategori adı, dışa aktarma çıktısından okunur; böylece
  // içe aktarma dosyası gerçek katalog verisiyle eşleşir.
  const beforeText = await fetchAsUser(page, "/api/admin/products/export?bicim=csv");
  expect(beforeText).toContain("200::");
  expect(beforeText).not.toContain(validName);

  const exportRows = beforeText
    .slice(beforeText.indexOf("::") + 2)
    .replace(/^\ufeff/, "")
    .split("\r\n")
    .map((line) => line.split('","').map((cell) => cell.replace(/^"|"$/g, "")));

  const categoryIndex = exportRows[0]?.indexOf("category_tr") ?? -1;
  expect(categoryIndex).toBeGreaterThanOrEqual(0);

  const categoryName = exportRows[1]?.[categoryIndex] ?? "";
  expect(categoryName.length).toBeGreaterThan(0);

  const file = csv([
    [
      `E2E-${suffix}-1`,
      `E2E-SKU-${suffix}-1`,
      validName,
      `E2E Import ${suffix}`,
      categoryName,
      "Kısa açıklama",
      "Short description",
      "IN_STOCK",
      "PIECE",
    ],
    // Bilinmeyen stok durumu: hata olarak raporlanmalıdır (şartname 21.7).
    [
      `E2E-${suffix}-2`,
      `E2E-SKU-${suffix}-2`,
      `${validName} Hatalı`,
      `E2E Import ${suffix} Invalid`,
      categoryName,
      "Kısa açıklama",
      "Short description",
      "STOKTA",
      "PIECE",
    ],
  ]);

  await page.goto("/admin/import");
  await page.setInputFiles("input[type=file]", {
    name: `e2e-${suffix}.csv`,
    mimeType: "text/csv",
    buffer: file,
  });
  await page.selectOption("select[name=mode]", "UPDATE_EXISTING");
  await page.click("button:has-text('Dosyayı doğrula')");

  await page.waitForURL(/\/admin\/import\/[0-9a-f-]{36}/, { timeout: 30_000 });

  // Önizleme: hatalı satır gerekçesiyle açıklanır (şartname 21.6 adım 5).
  await expect(page.getByText("Onayınız bekleniyor")).toBeVisible();
  await expect(page.getByText("Bilinmeyen stok durumu", { exact: false })).toBeVisible();

  // Onaydan önce hiçbir ürün yazılmamalıdır (şartname 21.6, 21.10).
  const duringText = await fetchAsUser(page, "/api/admin/products/export?bicim=csv");
  expect(duringText).not.toContain(validName);

  const jobUrl = page.url();

  // Tetikleyici ve onay düğmesi aynı metni taşır; onay düğmesi diyalog
  // içindeki gönder düğmesidir.
  await page.getByRole("button", { name: "Onayla ve içe aktar" }).first().click();
  await expect(page.locator("dialog[open]")).toBeVisible();
  await page.locator("dialog[open] button[type=submit]").click();
  await page.waitForURL(/sonuc=uygulandi/, { timeout: 60_000 });

  await expect(page.getByText("İçe aktarma tamamlandı")).toBeVisible();

  // Geçerli satır yazıldı, hatalı satır yazılmadı.
  const afterText = await fetchAsUser(page, "/api/admin/products/export?bicim=csv");

  expect(afterText).toContain(validName);
  expect(afterText).not.toContain(`${validName} Hatalı`);

  // Sonuç raporu indirilebilir (şartname 21.6 adım 10).
  const jobId = jobUrl.split("/admin/import/")[1]?.split("?")[0] ?? "";
  const report = await fetchAsUser(page, `/api/admin/import-jobs/${jobId}/report`);

  expect(report).toContain("200::");
  expect(report).toContain("ERROR");

  // Aynı dosya tekrar yüklenince tekrar kayıt olarak tanınır (şartname 21.9).
  await page.goto("/admin/import");
  await page.setInputFiles("input[type=file]", {
    name: `e2e-${suffix}-tekrar.csv`,
    mimeType: "text/csv",
    buffer: file,
  });
  await page.selectOption("select[name=mode]", "SKIP_DUPLICATES");
  await page.click("button:has-text('Dosyayı doğrula')");
  await page.waitForURL(/\/admin\/import\/[0-9a-f-]{36}/, { timeout: 30_000 });

  await expect(page.getByText("Atlanacak").first()).toBeVisible();

  // Temizlik: içe aktarılan ürün arşivlenir.
  await page.goto(`/admin/products?arama=${encodeURIComponent(validName)}`);
  const row = page.locator("table tbody tr", { hasText: validName });
  await expect(row).toHaveCount(1);
  await row.getByRole("button", { name: "Arşivle" }).click();
  await page.getByRole("button", { name: "Arşive taşı" }).click();
  await page.waitForURL(/sonuc=arsivlendi/, { timeout: 30_000 });
});

test("şablon indirilebilir", async ({ page }) => {
  await signIn(page);

  const csvTemplate = await fetchAsUser(page, "/api/admin/import-template?format=csv");
  expect(csvTemplate).toContain("200::");
  expect(csvTemplate).toContain("name_tr");

  // XLSX bir ZIP kabıdır; ilk iki bayt "PK" olmalıdır.
  const xlsxHead = await page.evaluate(async () => {
    const response = await fetch("/api/admin/import-template?format=xlsx", {
      credentials: "same-origin",
    });
    const bytes = new Uint8Array((await response.arrayBuffer()).slice(0, 2));

    return `${response.status}::${String.fromCharCode(...bytes)}`;
  });

  expect(xlsxHead).toBe("200::PK");
});
