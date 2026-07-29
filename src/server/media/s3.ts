import { AwsClient } from "aws4fetch";

import { env } from "@/lib/env";

import type { StorageAdapter } from "./storage";

/**
 * S3 uyumlu nesne depolama adaptörü (şartname 23.1, 27.5, 34.2).
 *
 * Yalnızca üç işlem gerekir: yaz, oku, sil. Bu yüzden ağır bir SDK yerine
 * imzalama kitaplığı ve `fetch` kullanılır; adaptör AWS S3, Cloudflare R2,
 * MinIO ve Backblaze B2 gibi S3 uyumlu sağlayıcılarla `STORAGE_ENDPOINT`
 * üzerinden çalışır.
 *
 * Nesneler hiçbir zaman herkese açık yazılmaz; okuma uygulamanın yetkili
 * uçları üzerinden yapılır (şartname 16.3).
 */

let client: AwsClient | null = null;

function getClient(): AwsClient {
  if (client === null) {
    client = new AwsClient({
      accessKeyId: env.STORAGE_ACCESS_KEY,
      secretAccessKey: env.STORAGE_SECRET_KEY,
      region: env.STORAGE_REGION,
      service: "s3",
    });
  }

  return client;
}

/**
 * Anahtarı nesne adresine çevirir.
 *
 * Anahtar uygulama tarafından üretilir (UUID + uzantı) ama yine de yol geçişi
 * ve mutlak adres denemelerine karşı denetlenir (şartname 27.5).
 */
function objectUrl(key: string): string {
  if (key.startsWith("/") || key.includes("..") || key.includes("://")) {
    throw new Error("Geçersiz dosya yolu.");
  }

  const base = env.STORAGE_ENDPOINT.replace(/\/+$/, "");
  const bucket = env.STORAGE_BUCKET;
  const encoded = key
    .split("/")
    .map((part) => encodeURIComponent(part))
    .join("/");

  return `${base}/${bucket}/${encoded}`;
}

async function assertOk(response: Response, action: string, key: string): Promise<void> {
  if (response.ok) {
    return;
  }

  // Sağlayıcının XML hata gövdesi kullanıcıya gösterilmez; yalnızca loglanır.
  const detail = await response.text().catch(() => "");

  throw new Error(
    `Depolama ${action} işlemi başarısız (${response.status}) — anahtar: ${key}. ${detail.slice(0, 200)}`,
  );
}

export function createS3Adapter(): StorageAdapter {
  return {
    name: "s3",

    async save(key, data, contentType) {
      const response = await getClient().fetch(objectUrl(key), {
        method: "PUT",
        body: new Uint8Array(data),
        headers: {
          "Content-Type": contentType || "application/octet-stream",
          "Content-Length": String(data.byteLength),
        },
      });

      await assertOk(response, "yazma", key);
    },

    async read(key) {
      const response = await getClient().fetch(objectUrl(key), { method: "GET" });

      await assertOk(response, "okuma", key);

      return Buffer.from(await response.arrayBuffer());
    },

    async remove(key) {
      const response = await getClient().fetch(objectUrl(key), { method: "DELETE" });

      // S3 olmayan nesnenin silinmesine 204 döner; bu bir hata değildir.
      if (response.status === 404) {
        return;
      }

      await assertOk(response, "silme", key);
    },
  };
}

/** Testlerin istemciyi sıfırlayabilmesi için. */
export function resetS3Client(): void {
  client = null;
}

/** Anahtar denetimi ayrıca test edilir. */
export { objectUrl as s3ObjectUrl };
