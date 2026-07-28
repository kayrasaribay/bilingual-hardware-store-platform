import Link from "next/link";

import { prisma } from "@/lib/db/client";
import { requireAdmin } from "@/server/auth/session";

/**
 * Gösterge paneli (şartname 18.2).
 *
 * Sayaçlar ve son kayıtlar veritabanından okunur. Hedef sayfası olmayan kartlar,
 * hedef sayfaları henüz bulunmadığı için eklenmemiştir; çalışmayan buton
 * bırakılmaz (şartname 48.18).
 */
export const dynamic = "force-dynamic";

export const metadata = {
  title: "Gösterge Paneli",
};

async function loadSummary() {
  const [
    activeProducts,
    draftProducts,
    outOfStockProducts,
    categories,
    newInquiries,
    inProgressInquiries,
    recentProducts,
    recentInquiries,
  ] = await Promise.all([
    prisma.product.count({ where: { publicationStatus: "PUBLISHED", isActive: true } }),
    prisma.product.count({ where: { publicationStatus: "DRAFT" } }),
    prisma.product.count({ where: { stockStatus: "OUT_OF_STOCK" } }),
    prisma.category.count({ where: { archivedAt: null } }),
    prisma.inquiry.count({ where: { status: "NEW", archivedAt: null } }),
    prisma.inquiry.count({ where: { status: "IN_PROGRESS", archivedAt: null } }),
    prisma.product.findMany({
      where: { archivedAt: null },
      orderBy: { createdAt: "desc" },
      take: 5,
      include: { translations: { where: { locale: "TR" } } },
    }),
    prisma.inquiry.findMany({
      where: { archivedAt: null },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
  ]);

  return {
    activeProducts,
    draftProducts,
    outOfStockProducts,
    categories,
    newInquiries,
    inProgressInquiries,
    recentProducts,
    recentInquiries,
  };
}

export default async function AdminDashboardPage() {
  const admin = await requireAdmin();
  const summary = await loadSummary();

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-xl font-semibold">Hoş geldiniz, {admin.fullName}</h1>
        <p className="mt-1 text-sm text-foreground-muted">Mağaza içeriğinin özeti aşağıdadır.</p>
      </header>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard label="Yayındaki ürün" value={summary.activeProducts} />
        <StatCard label="Taslak ürün" value={summary.draftProducts} />
        <StatCard label="Stokta olmayan ürün" value={summary.outOfStockProducts} />
        <StatCard label="Toplam kategori" value={summary.categories} />
        <StatCard label="Yeni talep" value={summary.newInquiries} />
        <StatCard label="İşlemdeki talep" value={summary.inProgressInquiries} />
      </div>

      {/* Hızlı ekleme kartları (şartname 18.2). "İçe aktarma başlat" hedefi
          Aşama 10'da doğacağı için henüz eklenmedi (şartname 48.18). */}
      <div className="flex flex-wrap gap-3">
        <Link
          href="/admin/products/new"
          className="rounded bg-accent px-4 py-2 text-sm text-accent-foreground"
        >
          Hızlı ürün ekle
        </Link>
        <Link
          href="/admin/categories/new"
          className="rounded border border-border px-4 py-2 text-sm"
        >
          Hızlı kategori ekle
        </Link>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <RecentList
          title="Son eklenen ürünler"
          emptyText="Henüz ürün eklenmemiş."
          items={summary.recentProducts.map((product) => ({
            id: product.id,
            primary: product.translations[0]?.name ?? "Adsız ürün",
            secondary: new Date(product.createdAt).toLocaleDateString("tr-TR"),
          }))}
        />
        <RecentList
          title="Son gelen talepler"
          emptyText="Yeni talep bulunmuyor."
          items={summary.recentInquiries.map((inquiry) => ({
            id: inquiry.id,
            primary: `${inquiry.fullName} — ${inquiry.referenceNumber}`,
            secondary: new Date(inquiry.createdAt).toLocaleDateString("tr-TR"),
          }))}
        />
      </div>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-card border border-border bg-surface p-4">
      <p className="text-sm text-foreground-muted">{label}</p>
      <p className="mt-1 text-2xl font-semibold">{value}</p>
    </div>
  );
}

type RecentItem = { id: string; primary: string; secondary: string };

function RecentList({
  title,
  emptyText,
  items,
}: {
  title: string;
  emptyText: string;
  items: RecentItem[];
}) {
  return (
    <section className="rounded-card border border-border bg-surface p-4">
      <h2 className="text-base font-semibold">{title}</h2>

      {items.length === 0 ? (
        <p className="mt-2 text-sm text-foreground-muted">{emptyText}</p>
      ) : (
        <ul className="mt-3 divide-y divide-border">
          {items.map((item) => (
            <li key={item.id} className="flex flex-wrap justify-between gap-2 py-2 text-sm">
              <span className="min-w-0 wrap-break-word">{item.primary}</span>
              <span className="text-foreground-muted">{item.secondary}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
