/**
 * WhatsApp talep akışı (şartname 12).
 *
 * Sorumluluklar ayrılmıştır: numara sadeleştirme, şablon değişkenleri,
 * mesaj üretimi ve bağlantı üretimi. Hepsi saf fonksiyondur; hem sunucuda
 * hem istemcide çalışır ve birim testi yazılabilir.
 *
 * Uygulama mağaza adına mesaj göndermez; yalnızca hazır mesajı taşıyan
 * bağlantı üretir (şartname 12.2).
 */

/** Şablonda kullanılabilecek değişkenler (şartname 12.5). */
export const TEMPLATE_VARIABLES = [
  "product_name",
  "quantity",
  "unit",
  "product_url",
  "sku",
] as const;

export type TemplateVariable = (typeof TEMPLATE_VARIABLES)[number];

/** Mesajın anlamlı olması için şablonda bulunması gereken değişkenler. */
export const REQUIRED_TEMPLATE_VARIABLES: TemplateVariable[] = ["product_name", "quantity"];

const VARIABLE_PATTERN = /\{\{\s*([a-z_]+)\s*\}\}/g;

/** Şartname 12.3 ve Ek A'daki varsayılan şablonlar. */
export const DEFAULT_PRODUCT_TEMPLATE_TR =
  "Merhaba, {{product_name}} ürününden {{quantity}} {{unit}} için fiyat ve stok bilgisi almak istiyorum.";

export const DEFAULT_PRODUCT_TEMPLATE_EN =
  "Hello, I would like to ask for price and stock information for {{quantity}} {{unit}} of {{product_name}}.";

/** Şablonda geçen tüm değişken adlarını sırayla döndürür. */
export function extractTemplateVariables(template: string): string[] {
  return [...template.matchAll(VARIABLE_PATTERN)].map((match) => match[1] ?? "");
}

/** Tanınmayan değişkenler kaydetme sırasında uyarı üretir (şartname 12.5). */
export function findUnknownVariables(template: string): string[] {
  const known = new Set<string>(TEMPLATE_VARIABLES);

  return [...new Set(extractTemplateVariables(template))].filter((name) => !known.has(name));
}

/** Şablonda bulunmayan zorunlu değişkenleri döndürür. */
export function findMissingRequiredVariables(template: string): TemplateVariable[] {
  const used = new Set(extractTemplateVariables(template));

  return REQUIRED_TEMPLATE_VARIABLES.filter((name) => !used.has(name));
}

/**
 * Şablondaki değişkenleri değerlerle değiştirir.
 * Tanınmayan değişken metinden çıkarılır; ham `{{...}}` mesajda kalmaz.
 */
export function renderTemplate(template: string, values: Record<TemplateVariable, string>): string {
  const known = new Set<string>(TEMPLATE_VARIABLES);

  return (
    template
      .replace(VARIABLE_PATTERN, (_match, name: string) =>
        known.has(name) ? values[name as TemplateVariable] : "",
      )
      // Değişken boş kaldığında oluşan fazla boşluklar temizlenir.
      .replace(/[ \t]{2,}/g, " ")
      .split("\n")
      .map((line) => line.trim())
      .join("\n")
      .trim()
  );
}

export type PhoneNormalizationResult =
  | { valid: true; digits: string }
  | { valid: false; reason: "empty" | "too-short" | "too-long" | "local-format" };

/**
 * WhatsApp bağlantısı için numarayı yalnızca rakamlara indirger.
 *
 * `+`, boşluk, parantez ve tire temizlenir. `wa.me` uluslararası biçim
 * beklediği için ülke kodu olmadan yazılmış yerel numara (0 ile başlayan)
 * reddedilir; ülke kodu tahmin edilmez.
 */
export function normalizeWhatsappNumber(raw: string): PhoneNormalizationResult {
  const trimmed = raw.trim();

  if (trimmed === "") {
    return { valid: false, reason: "empty" };
  }

  const digits = trimmed.replace(/\D/g, "");

  if (digits === "") {
    return { valid: false, reason: "empty" };
  }

  // Ülke kodu yerine 0 ile başlayan yerel biçim; doğru ülke kodu tahmin
  // edilemeyeceği için bağlantı üretilmez (şartname 30.1).
  if (!trimmed.startsWith("+") && digits.startsWith("0")) {
    return { valid: false, reason: "local-format" };
  }

  // E.164: en az 8, en fazla 15 rakam.
  if (digits.length < 8) {
    return { valid: false, reason: "too-short" };
  }

  if (digits.length > 15) {
    return { valid: false, reason: "too-long" };
  }

  return { valid: true, digits };
}

/**
 * WhatsApp bağlantısı üretir. Numara geçersizse `null` döner; arayüz bozuk
 * bağlantı göstermek yerine düğmeyi gizler.
 *
 * Mesaj yalnızca sorgu parametresi olarak kodlanır; HTML olarak yorumlanmaz.
 */
export function buildWhatsappUrl(rawNumber: string, message?: string): string | null {
  const phone = normalizeWhatsappNumber(rawNumber);

  if (!phone.valid) {
    return null;
  }

  const base = `https://wa.me/${phone.digits}`;

  if (message === undefined || message.trim() === "") {
    return base;
  }

  return `${base}?text=${encodeURIComponent(message)}`;
}

export type ProductMessageInput = {
  template: string;
  productName: string;
  quantity: string;
  unit: string;
  sku: string | null;
  productUrl: string;
  includeProductUrl: boolean;
  includeSku: boolean;
  /** "Ürün:" ve "Ürün kodu:" gibi satır etiketleri dile göre değişir. */
  labels: { productUrl: string; sku: string };
};

/**
 * Ürün talep mesajını üretir (şartname 12.3).
 *
 * Şablonda `{{product_url}}` veya `{{sku}}` kullanılmamışsa ve ilgili ayar
 * açıksa bunlar ayrı satır olarak eklenir. Fiyat bilgisi hiçbir koşulda
 * mesaja girmez (şartname 3.3).
 */
export function buildProductMessage(input: ProductMessageInput): string {
  const sku = input.sku ?? "";
  const usesUrl = extractTemplateVariables(input.template).includes("product_url");
  const usesSku = extractTemplateVariables(input.template).includes("sku");

  const lines = [
    renderTemplate(input.template, {
      product_name: input.productName,
      quantity: input.quantity,
      unit: input.unit,
      product_url: input.includeProductUrl ? input.productUrl : "",
      sku: input.includeSku ? sku : "",
    }),
  ];

  if (input.includeProductUrl && !usesUrl && input.productUrl !== "") {
    lines.push(`${input.labels.productUrl} ${input.productUrl}`);
  }

  if (input.includeSku && !usesSku && sku !== "") {
    lines.push(`${input.labels.sku} ${sku}`);
  }

  return lines.filter((line) => line !== "").join("\n");
}
