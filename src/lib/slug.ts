/**
 * Slug üretimi (şartname 20.4).
 *
 * Türkçe karakterler ASCII karşılıklarına çevrilir. `İ` ve `I` harflerinin
 * JavaScript'teki küçültme davranışı Türkçeden farklı olduğu için eşleme
 * küçültmeden önce yapılır.
 */
const TURKISH_LETTERS: Record<string, string> = {
  ç: "c",
  ğ: "g",
  ı: "i",
  ö: "o",
  ş: "s",
  ü: "u",
  Ç: "c",
  Ğ: "g",
  İ: "i",
  I: "i",
  Ö: "o",
  Ş: "s",
  Ü: "u",
};

/** Slug alanlarının veritabanındaki pratik üst sınırı. */
export const SLUG_MAX_LENGTH = 80;

export function slugify(value: string): string {
  return (
    value
      .replace(/[çğıöşüÇĞİIÖŞÜ]/g, (letter) => TURKISH_LETTERS[letter] ?? letter)
      .toLowerCase()
      // Kalan aksanlı harfler (é, ñ gibi) ayrıştırılıp işaretleri atılır.
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .slice(0, SLUG_MAX_LENGTH)
      .replace(/^-+|-+$/g, "")
  );
}
