import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

import { env } from "@/lib/env";

import { createS3Adapter } from "./s3";

/**
 * Depolama adaptörü (şartname 23.1, 34.2).
 *
 * İş mantığı tek bir sağlayıcıya bağlı değildir: geliştirmede yerel disk,
 * üretimde S3 uyumlu nesne depolama kullanılır. Sağlayıcı `STORAGE_PROVIDER`
 * ile seçilir; yeni bir sağlayıcı yalnızca bu arayüzü uygulayarak eklenir.
 */
export type StorageAdapter = {
  readonly name: string;
  save(key: string, data: Buffer, contentType: string): Promise<void>;
  read(key: string): Promise<Buffer>;
  remove(key: string): Promise<void>;
};

/** Yerel disk adaptörü. Dosyalar depo dışındaki `uploads/` klasörüne yazılır. */
function createLocalAdapter(): StorageAdapter {
  const root = path.resolve(process.cwd(), "uploads");

  /** Anahtarın kök klasör dışına çıkmasını engeller (yol geçişi koruması). */
  function resolveKey(key: string): string {
    const target = path.resolve(root, key);

    if (target !== root && !target.startsWith(`${root}${path.sep}`)) {
      throw new Error("Geçersiz dosya yolu.");
    }

    return target;
  }

  return {
    name: "local",
    async save(key, data) {
      const target = resolveKey(key);
      await mkdir(path.dirname(target), { recursive: true });
      await writeFile(target, data);
    },
    async read(key) {
      return readFile(resolveKey(key));
    },
    async remove(key) {
      await unlink(resolveKey(key));
    },
  };
}

let adapter: StorageAdapter | null = null;

export function getStorageAdapter(): StorageAdapter {
  if (adapter) {
    return adapter;
  }

  if (env.STORAGE_PROVIDER === "local") {
    adapter = createLocalAdapter();
    return adapter;
  }

  // S3 için gerekli değişkenler `@/lib/env` içinde zorunlu kılınmıştır;
  // eksik yapılandırmayla sessizce yerel diske düşülmez.
  adapter = createS3Adapter();

  return adapter;
}

/** Testlerin adaptörü sıfırlayabilmesi için. */
export function resetStorageAdapter(): void {
  adapter = null;
}
