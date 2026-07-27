/**
 * Yönlendirmeden sonra gösterilen sonuç mesajı (şartname 41.5).
 *
 * Kayıt ve silme işlemleri listeye döndüğü için sonuç adres satırındaki
 * `durum` değeriyle taşınır. Mesaj metni koddan gelir; adres satırındaki
 * değer yalnızca bilinen anahtarlarla eşleştirilir.
 */
type StatusBannerProps = {
  status: string | undefined;
  messages: Record<string, string>;
};

export function StatusBanner({ status, messages }: StatusBannerProps) {
  const message = status === undefined ? undefined : messages[status];

  if (!message) {
    return null;
  }

  return (
    <p
      role="status"
      className="rounded border border-emerald-300 bg-emerald-50 p-3 text-sm text-emerald-800"
    >
      {message}
    </p>
  );
}
