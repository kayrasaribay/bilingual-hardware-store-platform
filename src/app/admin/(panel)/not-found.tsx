import Link from "next/link";

export const metadata = { title: "Kayıt bulunamadı" };

/** Panelde olmayan kayıt veya sayfa (şartname 32.2). */
export default function PanelNotFound() {
  return (
    <div className="rounded-card border border-border bg-surface p-6">
      <h1 className="text-lg font-semibold">Kayıt bulunamadı</h1>
      <p className="mt-2 text-sm text-foreground-muted">
        Aradığınız kayıt silinmiş veya adres yanlış olabilir. Listeden tekrar seçebilirsiniz.
      </p>

      <div className="mt-4 flex flex-wrap gap-3">
        <Link href="/admin" className="rounded bg-accent px-4 py-2 text-sm text-accent-foreground">
          Gösterge paneline dön
        </Link>
        <Link href="/admin/products" className="rounded border border-border px-4 py-2 text-sm">
          Ürünlere git
        </Link>
      </div>
    </div>
  );
}
