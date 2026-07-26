import type { Metadata } from "next";
import "@/styles/globals.css";

/**
 * Geçici genel başlık. Firma adı ve site açıklaması sonraki aşamada
 * site ayarlarından okunacaktır; kaynak koda sabitlenmez (şartname 48.3).
 */
export const metadata: Metadata = {
  title: "Ürün Kataloğu",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  // Dil segmenti (/tr, /en) Aşama 7'de eklenecektir; varsayılan Türkçedir.
  return (
    <html lang="tr">
      <body>{children}</body>
    </html>
  );
}
