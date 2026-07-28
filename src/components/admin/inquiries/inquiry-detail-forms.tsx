"use client";

import { SelectField, TextAreaField } from "@/components/admin/field";
import { FormSection } from "@/components/admin/form-section";
import { INQUIRY_STATUSES, INQUIRY_STATUS_LABELS } from "@/server/inquiries/constants";
import type { InquiryStatus } from "@/generated/prisma/client";

import {
  addInternalNoteAction,
  changeInquiryStatusAction,
} from "@/app/admin/(panel)/requests/actions";

/**
 * Talep detayındaki iki form (şartname 17.2, 17.3).
 *
 * Panel formlarının ortak kabuğu (`FormSection`) yeniden kullanılır: yükleniyor
 * durumu, hata mesajı, başarı bildirimi ve doğrulama hatasında değerlerin
 * korunması aynı davranışı paylaşır.
 */

export function InquiryStatusForm({
  inquiryId,
  currentStatus,
}: {
  inquiryId: string;
  currentStatus: InquiryStatus;
}) {
  return (
    <FormSection
      title="Durumu değiştir"
      description="Her değişiklik, isteğe bağlı notuyla birlikte durum geçmişine yazılır."
      submitLabel="Durumu güncelle"
      action={changeInquiryStatusAction.bind(null, inquiryId)}
    >
      {(fieldErrors) => (
        <>
          <SelectField
            name="toStatus"
            label="Yeni durum"
            required
            defaultValue={currentStatus}
            errors={fieldErrors?.toStatus}
            options={INQUIRY_STATUSES.map((status) => ({
              value: status,
              label: INQUIRY_STATUS_LABELS[status],
            }))}
          />

          <TextAreaField
            name="note"
            label="Değişiklik notu"
            hint="İsteğe bağlı. Bu not durum geçmişinde görünür."
            rows={2}
            errors={fieldErrors?.note}
          />
        </>
      )}
    </FormSection>
  );
}

export function InternalNoteForm({ inquiryId }: { inquiryId: string }) {
  return (
    <FormSection
      title="İç not ekle"
      description="İç notlar yalnızca yönetim panelinde görünür; müşteriye gönderilmez."
      submitLabel="Notu ekle"
      action={addInternalNoteAction.bind(null, inquiryId)}
    >
      {(fieldErrors) => (
        <TextAreaField name="body" label="Not" required rows={3} errors={fieldErrors?.body} />
      )}
    </FormSection>
  );
}
