import { hash, verify, type Algorithm, type Options } from "@node-rs/argon2";

/**
 * Parola özetleme (şartname 27.2, 34.1).
 * Argon2id kullanılır; parola hiçbir yerde açık metin saklanmaz veya loglanmaz.
 *
 * Parametreler OWASP'ın önerdiği başlangıç değerlerine yakındır: 19 MiB bellek,
 * 2 geçiş. Üretilen özet, kullanılan parametreleri kendi içinde taşır; bu yüzden
 * ileride değer değiştirilse bile eski özetler doğrulanmaya devam eder.
 */
/**
 * Kütüphanenin `Algorithm` sabiti tip tanımında ambient const enum olduğundan
 * `isolatedModules` ile doğrudan kullanılamaz. Argon2id'nin sayısal karşılığı 2'dir.
 */
const ARGON2ID = 2 as Algorithm;

const hashOptions: Options = {
  algorithm: ARGON2ID,
  memoryCost: 19456,
  timeCost: 2,
  parallelism: 1,
};

export function hashPassword(password: string): Promise<string> {
  return hash(password, hashOptions);
}

export async function verifyPassword(passwordHash: string, password: string): Promise<boolean> {
  try {
    return await verify(passwordHash, password, hashOptions);
  } catch {
    // Bozuk veya tanınmayan özet biçimi hata olarak değil, başarısız doğrulama
    // olarak ele alınır.
    return false;
  }
}
