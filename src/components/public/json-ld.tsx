import type { JsonLd } from "@/server/seo/structured-data";

/**
 * Yapısal veriyi sayfaya gömer (şartname 24.4).
 *
 * `</script>` dizisi kaçırılır; aksi halde içerikten gelen bir metin script
 * etiketini erken kapatabilirdi (şartname 27.4).
 */
export function JsonLdScript({ data }: { data: (JsonLd | null)[] }) {
  const payload = data.filter((item): item is JsonLd => item !== null);

  if (payload.length === 0) {
    return null;
  }

  const json = JSON.stringify(payload.length === 1 ? payload[0] : payload).replace(
    /<\/(script)/gi,
    "<\\/$1",
  );

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: json }}
      suppressHydrationWarning
    />
  );
}
