import type { Prisma } from "@/generated/prisma/client";

/**
 * Slug değişikliği yönlendirmeleri (şartname 20.4, 24.7, 28.20).
 *
 * Bu aşamada yalnızca kayıt tutulur: bir kaydın adresi değiştiğinde eski adres
 * yenisine işaret eder. Yönlendirmenin isteklere uygulanması ve yönetim
 * arayüzü Aşama 11 kapsamındadır.
 *
 * Kayıt her zaman çağıran işlemin transaction'ı içinde yapılır; slug
 * güncellemesi geri alınırsa yönlendirme de geri alınır.
 */
export type PathChange = {
  from: string;
  to: string;
};

/**
 * Adresi değişen kayıtlar için yönlendirme yazar.
 *
 * - Adres değişmemişse kayıt oluşturulmaz.
 * - Aynı kaynak adres tekrar değişirse kayıt güncellenir; böylece zincir
 *   oluşmaz ve `sourcePath` benzersiz kalır.
 * - Yeni adres daha önce kaynak olarak kaydedilmişse (A→B ardından B→A gibi)
 *   o kayıt silinir; kendine dönen yönlendirme bırakılmaz.
 */
export async function recordPathChanges(
  tx: Prisma.TransactionClient,
  changes: PathChange[],
): Promise<void> {
  for (const change of changes) {
    if (change.from === change.to) {
      continue;
    }

    await tx.redirect.deleteMany({ where: { sourcePath: change.to } });

    await tx.redirect.upsert({
      where: { sourcePath: change.from },
      create: { sourcePath: change.from, destinationPath: change.to },
      update: { destinationPath: change.to, isActive: true },
    });

    // Eski adrese işaret eden yönlendirmeler yeni adrese taşınır.
    await tx.redirect.updateMany({
      where: { destinationPath: change.from },
      data: { destinationPath: change.to },
    });
  }
}
