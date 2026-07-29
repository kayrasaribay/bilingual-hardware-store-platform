import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db/client";

/**
 * Slug değişikliği yönlendirmeleri (şartname 20.4, 24.7, 28.20).
 *
 * Bir kaydın adresi değiştiğinde eski adres yenisine işaret eder ve eski
 * bağlantılar kırılmaz. Kayıt her zaman çağıran işlemin transaction'ı içinde
 * yapılır; slug güncellemesi geri alınırsa yönlendirme de geri alınır.
 *
 * Yönlendirme, adresi bulunamayan sayfanın sunucu bileşeninde çözülür.
 * Veritabanı erişimi gerektirdiği için ara katmanda değil burada yapılır.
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

/**
 * Verilen adres için hedef adresi çözer (şartname 24.7).
 *
 * Zincir takip edilir ama sınırlıdır: `recordPathChanges` zincir oluşmasını
 * engeller, yine de veriye elle dokunulmuş olabileceği için en fazla birkaç
 * adım izlenir ve döngü tespit edilirse yönlendirme uygulanmaz.
 */
const MAX_REDIRECT_HOPS = 5;

export async function resolveRedirect(sourcePath: string): Promise<string | null> {
  const seen = new Set<string>([sourcePath]);
  let current = sourcePath;

  for (let hop = 0; hop < MAX_REDIRECT_HOPS; hop += 1) {
    const redirect = await prisma.redirect.findFirst({
      where: { sourcePath: current, isActive: true },
      select: { destinationPath: true },
    });

    if (!redirect) {
      // İlk adımda hiç kayıt yoksa yönlendirme yoktur.
      return current === sourcePath ? null : current;
    }

    // Döngü: hedef daha önce görülmüşse yönlendirme uygulanmaz.
    if (seen.has(redirect.destinationPath)) {
      return null;
    }

    seen.add(redirect.destinationPath);
    current = redirect.destinationPath;
  }

  // Zincir çok uzunsa güvenli davranış yönlendirmemektir.
  return null;
}
