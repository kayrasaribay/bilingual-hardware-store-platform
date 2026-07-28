import type { NextConfig } from "next";

/**
 * Halka açık adres segmentleri dile göre değişir (şartname 7.2):
 * `/tr/urunler` ve `/en/products` aynı sayfayı gösterir. Uygulama içindeki
 * klasör adları dilden bağımsızdır; aşağıdaki eşleme ziyaretçinin gördüğü
 * adresi bu klasörlere bağlar. Segment tablosunun kaynağı
 * `src/lib/routes.ts` dosyasıdır.
 *
 * İngilizcede `brands`, `about` ve `contact` segmentleri klasör adlarıyla
 * aynı olduğu için eşleme gerektirmez.
 */
const SEGMENT_REWRITES: { locale: string; from: string; to: string }[] = [
  { locale: "tr", from: "urunler", to: "catalog" },
  { locale: "tr", from: "markalar", to: "brands" },
  { locale: "tr", from: "hakkimizda", to: "about" },
  { locale: "tr", from: "iletisim", to: "contact" },
  { locale: "tr", from: "toplu-alim", to: "bulk-purchase" },
  { locale: "en", from: "products", to: "catalog" },
];

const nextConfig: NextConfig = {
  // Derleme sırasında tip ve lint hatalarının gizlenmemesi için varsayılanlar korunur.
  reactStrictMode: true,

  async rewrites() {
    return SEGMENT_REWRITES.flatMap(({ locale, from, to }) => [
      { source: `/${locale}/${from}`, destination: `/${locale}/${to}` },
      { source: `/${locale}/${from}/:path*`, destination: `/${locale}/${to}/:path*` },
    ]);
  },
};

export default nextConfig;
