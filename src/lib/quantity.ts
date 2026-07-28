import type { SalesUnit } from "@/generated/prisma/client";

/**
 * WhatsApp talebindeki miktar alanı (şartname 11.6).
 *
 * Adet, paket, kutu, boy, rulo ve takım tam sayı ister; metre, kilogram ve
 * litre ondalıklı değeri destekler. Kullanıcının yazdığı ondalık ayırıcı
 * (virgül veya nokta) güvenli biçimde normalize edilir.
 */
const DECIMAL_UNITS: SalesUnit[] = ["METER", "KILOGRAM", "LITER"];

/** Ondalık değere izin verilen birimler. */
export function allowsDecimal(unit: SalesUnit): boolean {
  return DECIMAL_UNITS.includes(unit);
}

/** Ondalıklı birimlerde kullanılacak artış adımı. */
export function quantityStep(unit: SalesUnit): number {
  return allowsDecimal(unit) ? 0.5 : 1;
}

export type QuantityResult =
  | { valid: true; value: number; text: string }
  | { valid: false; reason: "empty" | "not-a-number" | "too-small" | "not-integer" };

/**
 * Girilen miktarı doğrular. Değer sıfırdan büyük olmalıdır; varsayılan 1'dir.
 */
export function parseQuantity(raw: string, unit: SalesUnit): QuantityResult {
  const trimmed = raw.trim().replace(",", ".");

  if (trimmed === "") {
    return { valid: false, reason: "empty" };
  }

  if (!/^\d*\.?\d*$/.test(trimmed)) {
    return { valid: false, reason: "not-a-number" };
  }

  const value = Number(trimmed);

  if (!Number.isFinite(value)) {
    return { valid: false, reason: "not-a-number" };
  }

  if (value <= 0) {
    return { valid: false, reason: "too-small" };
  }

  if (!allowsDecimal(unit) && !Number.isInteger(value)) {
    return { valid: false, reason: "not-integer" };
  }

  // Ondalıklı birimlerde en fazla iki basamak gösterilir.
  const rounded = allowsDecimal(unit) ? Math.round(value * 100) / 100 : value;

  return {
    valid: true,
    value: rounded,
    text: Number.isInteger(rounded) ? String(rounded) : String(rounded),
  };
}
