"use client";

import { useState } from "react";

import { saveWhatsappSettings } from "@/app/admin/(panel)/settings/actions";
import { Field, inputClassName } from "@/components/admin/field";
import { FormSection } from "@/components/admin/form-section";
import {
  buildProductMessage,
  findMissingRequiredVariables,
  findUnknownVariables,
  TEMPLATE_VARIABLES,
} from "@/lib/whatsapp";

/**
 * WhatsApp mesaj şablonları (şartname 12.5).
 *
 * Desteklenen değişkenler açıkça gösterilir, önizleme canlı üretilir ve
 * tanınmayan/eksik değişkenler kaydetmeden önce uyarı olarak belirtilir.
 * Numara "İletişim Bilgileri" bölümünde yönetilir.
 */
type WhatsappFormProps = {
  productMessageTemplateTr: string;
  productMessageTemplateEn: string;
  includeProductUrl: boolean;
  includeSku: boolean;
  /** Önizlemede kullanılacak örnek adres; site ayarlarındaki APP_URL'den gelir. */
  sampleProductUrl: string;
};

const SAMPLE = {
  tr: { productName: "Örnek Ürün", unit: "adet", urlLabel: "Ürün:", skuLabel: "Ürün kodu:" },
  en: {
    productName: "Sample Product",
    unit: "pieces",
    urlLabel: "Product:",
    skuLabel: "Product code:",
  },
};

export function WhatsappForm(props: WhatsappFormProps) {
  const [templateTr, setTemplateTr] = useState(props.productMessageTemplateTr);
  const [templateEn, setTemplateEn] = useState(props.productMessageTemplateEn);
  const [includeUrl, setIncludeUrl] = useState(props.includeProductUrl);
  const [includeSku, setIncludeSku] = useState(props.includeSku);

  function preview(template: string, sample: (typeof SAMPLE)["tr"]) {
    return buildProductMessage({
      template,
      productName: sample.productName,
      quantity: "10",
      unit: sample.unit,
      sku: "ORN-001",
      productUrl: props.sampleProductUrl,
      includeProductUrl: includeUrl,
      includeSku,
      labels: { productUrl: sample.urlLabel, sku: sample.skuLabel },
    });
  }

  function warnings(template: string) {
    const unknown = findUnknownVariables(template);
    const missing = findMissingRequiredVariables(template);
    const messages: string[] = [];

    if (unknown.length > 0) {
      messages.push(`Tanınmayan değişken: ${unknown.map((name) => `{{${name}}}`).join(", ")}`);
    }

    if (template.trim() !== "" && missing.length > 0) {
      messages.push(`Eksik zorunlu değişken: ${missing.map((name) => `{{${name}}}`).join(", ")}`);
    }

    return messages;
  }

  const trWarnings = warnings(templateTr);
  const enWarnings = warnings(templateEn);

  return (
    <FormSection
      title="WhatsApp Mesaj Şablonu"
      description="Ürün sayfasındaki WhatsApp talebinde kullanılan mesaj. Numara İletişim Bilgileri bölümünden yönetilir."
      action={saveWhatsappSettings}
    >
      {(fieldErrors) => (
        <>
          <div className="rounded border border-border bg-surface-muted p-3 text-sm">
            <p className="font-medium">Kullanılabilecek değişkenler</p>
            <ul className="mt-1 flex flex-wrap gap-2">
              {TEMPLATE_VARIABLES.map((name) => (
                <li key={name} className="rounded bg-surface px-2 py-0.5 font-mono text-xs">
                  {`{{${name}}}`}
                </li>
              ))}
            </ul>
            <p className="mt-2 text-xs text-foreground-muted">
              {`{{product_name}} ve {{quantity}} zorunludur. Diğer değişkenler isteğe bağlıdır.`}
            </p>
          </div>

          <Field label="Türkçe mesaj şablonu" errors={fieldErrors?.productMessageTemplateTr}>
            {(fieldProps) => (
              <textarea
                {...fieldProps}
                name="productMessageTemplateTr"
                value={templateTr}
                onChange={(event) => setTemplateTr(event.target.value)}
                rows={3}
                className={inputClassName}
              />
            )}
          </Field>

          {trWarnings.length > 0 ? (
            <p role="alert" className="text-sm text-amber-800">
              {trWarnings.join(" · ")}
            </p>
          ) : null}

          <div>
            <p className="text-sm font-medium">Türkçe önizleme</p>
            <pre className="mt-1 rounded border border-border bg-surface-muted p-3 text-sm break-all whitespace-pre-wrap">
              {preview(templateTr, SAMPLE.tr)}
            </pre>
          </div>

          <Field label="İngilizce mesaj şablonu" errors={fieldErrors?.productMessageTemplateEn}>
            {(fieldProps) => (
              <textarea
                {...fieldProps}
                name="productMessageTemplateEn"
                value={templateEn}
                onChange={(event) => setTemplateEn(event.target.value)}
                rows={3}
                className={inputClassName}
              />
            )}
          </Field>

          {enWarnings.length > 0 ? (
            <p role="alert" className="text-sm text-amber-800">
              {enWarnings.join(" · ")}
            </p>
          ) : null}

          <div>
            <p className="text-sm font-medium">İngilizce önizleme</p>
            <pre className="mt-1 rounded border border-border bg-surface-muted p-3 text-sm break-all whitespace-pre-wrap">
              {preview(templateEn, SAMPLE.en)}
            </pre>
          </div>

          {/* Önizleme anında güncellensin diye kutular kontrollüdür. */}
          <div className="grid gap-4 md:grid-cols-2">
            <label className="flex items-center gap-2 text-sm font-medium">
              <input
                type="checkbox"
                name="includeProductUrl"
                checked={includeUrl}
                onChange={(event) => setIncludeUrl(event.target.checked)}
                className="size-4 accent-accent"
              />
              Ürün bağlantısını mesaja ekle
            </label>

            <label className="flex items-center gap-2 text-sm font-medium">
              <input
                type="checkbox"
                name="includeSku"
                checked={includeSku}
                onChange={(event) => setIncludeSku(event.target.checked)}
                className="size-4 accent-accent"
              />
              Ürün kodunu (SKU) mesaja ekle
            </label>
          </div>
        </>
      )}
    </FormSection>
  );
}
