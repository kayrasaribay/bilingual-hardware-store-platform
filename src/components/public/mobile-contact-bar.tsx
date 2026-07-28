import type { Dictionary } from "@/lib/i18n/dictionaries";

/**
 * Mobilde ekranın altındaki sabit iletişim çubuğu (şartname 8.3).
 * İçeriği engellememesi için sayfa altına aynı yükseklikte boşluk bırakılır
 * ve güvenli alan (`safe-area`) dikkate alınır.
 */
type MobileContactBarProps = {
  dictionary: Dictionary;
  phone: string;
  whatsappUrl: string | null;
  mapPlaceUrl: string | null;
};

export function MobileContactBar({
  dictionary,
  phone,
  whatsappUrl,
  mapPlaceUrl,
}: MobileContactBarProps) {
  const actions = [
    phone !== ""
      ? { label: dictionary.actions.call, href: `tel:${phone.replace(/\s/g, "")}` }
      : null,
    whatsappUrl ? { label: dictionary.actions.whatsapp, href: whatsappUrl } : null,
    mapPlaceUrl ? { label: dictionary.actions.directions, href: mapPlaceUrl } : null,
  ].filter((action): action is { label: string; href: string } => action !== null);

  if (actions.length === 0) {
    return null;
  }

  return (
    <>
      {/* Sabit çubuk içeriğin üzerine gelmesin diye alt boşluk. */}
      <div aria-hidden="true" className="h-16 md:hidden" />

      <nav
        aria-label={dictionary.footer.contact}
        className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        <ul className="flex">
          {actions.map((action) => (
            <li key={action.href} className="flex-1">
              <a
                href={action.href}
                target={action.href.startsWith("http") ? "_blank" : undefined}
                rel={action.href.startsWith("http") ? "noreferrer noopener" : undefined}
                className="block px-2 py-4 text-center text-sm"
              >
                {action.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}
