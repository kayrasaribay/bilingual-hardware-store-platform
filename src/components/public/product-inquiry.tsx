"use client";

import { useId, useState } from "react";

import type { Dictionary } from "@/lib/i18n/dictionaries";
import { allowsDecimal, parseQuantity, quantityStep } from "@/lib/quantity";
import { buildProductMessage, buildWhatsappUrl } from "@/lib/whatsapp";
import type { SalesUnit } from "@/generated/prisma/client";

/**
 * Ürün talep akışı (şartname 11.6, 12.2).
 *
 * Ziyaretçi miktarı girer, "WhatsApp'tan Bilgi Al" düğmesi hazır mesajı
 * taşıyan bağlantıyı açar. Mesaj otomatik gönderilmez; gönderme kararı
 * kullanıcıdadır. Sayfa yenilenmez.
 *
 * Mesaj üretimi `@/lib/whatsapp` içindeki saf fonksiyonlardadır; burada
 * yalnızca form durumu tutulur.
 */
type ProductInquiryProps = {
  dictionary: Dictionary;
  whatsappNumber: string;
  phone: string;
  template: string;
  includeProductUrl: boolean;
  includeSku: boolean;
  productName: string;
  productUrl: string;
  sku: string | null;
  salesUnit: SalesUnit;
  unitLabel: string;
};

export function ProductInquiry({
  dictionary,
  whatsappNumber,
  phone,
  template,
  includeProductUrl,
  includeSku,
  productName,
  productUrl,
  sku,
  salesUnit,
  unitLabel,
}: ProductInquiryProps) {
  const [quantity, setQuantity] = useState("1");
  const inputId = useId();
  const errorId = `${inputId}-hata`;

  const parsed = parseQuantity(quantity, salesUnit);
  const step = quantityStep(salesUnit);

  function adjust(direction: 1 | -1) {
    const current = parsed.valid ? parsed.value : 1;
    // Miktar 1'in altına inmez (şartname 11.6).
    const next = Math.max(1, current + direction * step);

    setQuantity(allowsDecimal(salesUnit) ? String(Math.round(next * 100) / 100) : String(next));
  }

  const message = parsed.valid
    ? buildProductMessage({
        template,
        productName,
        quantity: parsed.text,
        unit: unitLabel,
        sku,
        productUrl,
        includeProductUrl,
        includeSku,
        labels: {
          productUrl: dictionary.product.messageUrlLabel,
          sku: dictionary.product.messageSkuLabel,
        },
      })
    : "";

  const whatsappUrl = parsed.valid ? buildWhatsappUrl(whatsappNumber, message) : null;

  return (
    <div className="space-y-3 rounded-card border border-border p-4">
      <div className="space-y-1">
        <label htmlFor={inputId} className="block text-sm font-medium">
          {dictionary.product.quantity}
        </label>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => adjust(-1)}
            disabled={parsed.valid && parsed.value <= 1}
            aria-label={dictionary.product.decrease}
            className="size-10 rounded border border-border text-lg disabled:opacity-40"
          >
            −
          </button>

          <input
            id={inputId}
            type="text"
            inputMode={allowsDecimal(salesUnit) ? "decimal" : "numeric"}
            value={quantity}
            onChange={(event) => setQuantity(event.target.value)}
            aria-describedby={parsed.valid ? undefined : errorId}
            aria-invalid={parsed.valid ? undefined : true}
            className="w-20 rounded border border-border bg-surface px-3 py-2 text-center text-sm focus:outline-2 focus:outline-offset-2 focus:outline-accent aria-[invalid=true]:border-red-600"
          />

          <button
            type="button"
            onClick={() => adjust(1)}
            aria-label={dictionary.product.increase}
            className="size-10 rounded border border-border text-lg"
          >
            +
          </button>

          <span className="text-sm text-foreground-muted">{unitLabel}</span>
        </div>

        {parsed.valid ? (
          <p className="text-xs text-foreground-muted">{dictionary.product.quantityHint}</p>
        ) : (
          <p id={errorId} role="alert" className="text-sm text-red-700">
            {dictionary.product.quantityInvalid}
          </p>
        )}
      </div>

      <div className="flex flex-wrap gap-3">
        {/* Numara eksik veya geçersizse bozuk bağlantı üretilmez. */}
        {whatsappUrl ? (
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded bg-accent px-4 py-2 text-sm text-accent-foreground"
          >
            {dictionary.product.askOnWhatsapp}
          </a>
        ) : (
          <p className="text-sm text-foreground-muted">
            {parsed.valid ? dictionary.product.whatsappUnavailable : ""}
          </p>
        )}

        {phone !== "" ? (
          <a
            href={`tel:${phone.replace(/\s/g, "")}`}
            className="rounded border border-border px-4 py-2 text-sm"
          >
            {dictionary.actions.call}
          </a>
        ) : null}
      </div>
    </div>
  );
}
