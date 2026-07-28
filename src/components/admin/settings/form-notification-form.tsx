"use client";

import { saveFormSettings } from "@/app/admin/(panel)/settings/actions";
import { CheckboxField, Field, TextAreaField, TextField } from "@/components/admin/field";
import { FormSection } from "@/components/admin/form-section";
import { ATTACHMENT_EXTENSIONS, type FormSettings } from "@/server/settings/form-schemas";

/**
 * Form ve bildirim ayarları (şartname 18.8).
 *
 * Bildirim alıcıları "İletişim Bilgileri" bölümünde tutulduğu için burada
 * tekrarlanmaz; bu bölüm dosya sınırlarını, izin verilen türleri ve spam
 * koruması değerlerini yönetir.
 */
type FormNotificationFormProps = {
  settings: FormSettings;
};

export function FormNotificationForm({ settings }: FormNotificationFormProps) {
  return (
    <FormSection
      title="Form ve Bildirim"
      description="Dosya yükleme sınırları, izin verilen dosya türleri ve spam koruması."
      action={saveFormSettings}
    >
      {(errors) => (
        <>
          <CheckboxField
            name="attachmentsEnabled"
            label="Toplu alım formunda dosya yüklemeye izin ver"
            hint="Kapatılırsa ziyaretçiler dosya ekleyemez."
            defaultChecked={settings.attachmentsEnabled}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              name="maxUploadMb"
              type="number"
              label="Dosya boyutu sınırı (MB)"
              defaultValue={String(settings.maxUploadMb)}
              errors={errors?.maxUploadMb}
            />
            <TextField
              name="maxFileCount"
              type="number"
              label="Gönderim başına dosya sayısı"
              defaultValue={String(settings.maxFileCount)}
              errors={errors?.maxFileCount}
            />
          </div>

          <Field label="İzin verilen dosya türleri" errors={errors?.allowedFileTypes}>
            {() => (
              <div className="flex flex-wrap gap-3">
                {ATTACHMENT_EXTENSIONS.map((extension) => (
                  <label key={extension} className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      name="allowedFileTypes"
                      value={extension}
                      defaultChecked={settings.allowedFileTypes.includes(extension)}
                      className="size-4 accent-accent"
                    />
                    {extension.toUpperCase()}
                  </label>
                ))}
              </div>
            )}
          </Field>

          <div className="grid gap-4 sm:grid-cols-3">
            <TextField
              name="minimumSubmitSeconds"
              type="number"
              label="En kısa doldurma süresi (sn)"
              hint="Bu süreden hızlı gönderimler reddedilir."
              defaultValue={String(settings.minimumSubmitSeconds)}
              errors={errors?.minimumSubmitSeconds}
            />
            <TextField
              name="maxSubmissionsPerHour"
              type="number"
              label="Saatlik gönderim hakkı"
              hint="Aynı IP adresi için."
              defaultValue={String(settings.maxSubmissionsPerHour)}
              errors={errors?.maxSubmissionsPerHour}
            />
            <TextField
              name="duplicateWindowMinutes"
              type="number"
              label="Tekrar gönderim engeli (dk)"
              hint="Aynı içerik bu süre boyunca tekrar kabul edilmez."
              defaultValue={String(settings.duplicateWindowMinutes)}
              errors={errors?.duplicateWindowMinutes}
            />
          </div>

          <TextField
            name="privacyUrl"
            type="url"
            label="Gizlilik bilgilendirmesi bağlantısı"
            hint="Boş bırakılırsa onay kutusunda bağlantı gösterilmez."
            defaultValue={settings.privacyUrl ?? ""}
            errors={errors?.privacyUrl}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <TextAreaField
              name="consentTextTr"
              label="Onay metni (Türkçe)"
              hint="Boş bırakılırsa varsayılan metin kullanılır."
              rows={2}
              defaultValue={settings.consentTextTr}
              errors={errors?.consentTextTr}
            />
            <TextAreaField
              name="consentTextEn"
              label="Onay metni (İngilizce)"
              hint="Boş bırakılırsa varsayılan metin kullanılır."
              rows={2}
              defaultValue={settings.consentTextEn}
              errors={errors?.consentTextEn}
            />
          </div>
        </>
      )}
    </FormSection>
  );
}
