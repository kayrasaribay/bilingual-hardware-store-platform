import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { LocaleCode } from "@/lib/i18n/locales";
import { getPublicFormSettings } from "@/server/inquiries/service";
import { issueFormTimestamp } from "@/server/inquiries/spam";
import { acceptAttribute } from "@/server/settings/form-schemas";

import { InquiryForm, type InquiryFormState } from "./inquiry-form";

/**
 * Talep formunun sunucu tarafı kabuğu (şartname 16).
 *
 * Dosya politikası ve onay metni yönetim panelinden gelir; forma yalnızca
 * hazır değerler geçirilir. Zaman damgası burada üretilir (şartname 16.5).
 */
type InquirySectionProps = {
  kind: "bulk" | "contact";
  locale: LocaleCode;
  dictionary: Dictionary;
  action: (state: InquiryFormState, formData: FormData) => Promise<InquiryFormState>;
};

export async function InquirySection({ kind, locale, dictionary, action }: InquirySectionProps) {
  const settings = await getPublicFormSettings();

  const consentText =
    (locale === "tr" ? settings.consentTextTr : settings.consentTextEn).trim() ||
    dictionary.forms.consent;

  const attachments =
    kind === "bulk" && settings.attachmentsEnabled
      ? {
          accept: acceptAttribute(settings.allowedFileTypes),
          extensions: [...settings.allowedFileTypes],
          maxCount: settings.maxFileCount,
          maxMb: settings.maxUploadMb,
        }
      : null;

  return (
    <InquiryForm
      kind={kind}
      dictionary={dictionary}
      action={action}
      startedAt={issueFormTimestamp()}
      consentText={consentText}
      privacyUrl={settings.privacyUrl}
      attachments={attachments}
    />
  );
}
