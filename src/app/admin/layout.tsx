import type { Metadata } from "next";

/**
 * Yönetim paneli kök yerleşimi.
 * Yetkilendirme kontrolü `(panel)` grubundaki yerleşimde yapılır; giriş sayfası
 * bu grubun dışında kalır. Panelin görsel kabuğu Aşama 4'te eklenecektir.
 */
export const metadata: Metadata = {
  // Yönetim paneli arama motorlarına kapalıdır (şartname 24.3).
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <div className="min-h-screen bg-[var(--color-surface-muted)]">{children}</div>;
}
