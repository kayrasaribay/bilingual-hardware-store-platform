import type { MetadataRoute } from "next";

import { env } from "@/lib/env";
import { absoluteUrl } from "@/server/seo/metadata";

/**
 * robots.txt (şartname 24.3).
 *
 * - Yönetim paneli ve API uçları hiçbir ortamda indekslenmez.
 * - Geliştirme ve önizleme ortamlarında tüm indeksleme kapatılır; canlı adres
 *   dışında bir `APP_URL` ile çalışan kopyalar arama sonuçlarına düşmez.
 */
export const dynamic = "force-dynamic";

/** Üretim dışı ortamda tüm site kapatılır. */
function isIndexable(): boolean {
  if (env.NODE_ENV !== "production") {
    return false;
  }

  // `localhost` veya IP üzerinden yayınlanan kopyalar indekslenmez.
  return !/^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?/i.test(env.APP_URL);
}

export default function robots(): MetadataRoute.Robots {
  if (!isIndexable()) {
    return { rules: [{ userAgent: "*", disallow: "/" }] };
  }

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin", "/admin/", "/api/"],
      },
    ],
    sitemap: absoluteUrl("/sitemap.xml"),
    host: env.APP_URL,
  };
}
