"use client";

import { CheckboxField, Field, SelectField } from "@/components/admin/field";
import { FormSection } from "@/components/admin/form-section";
import { DUPLICATE_MODE_HINTS, DUPLICATE_MODE_LABELS } from "@/server/import/rows";
import { MAX_IMPORT_MB, MAX_IMPORT_ROWS } from "@/server/import/constants";

import { validateImportAction } from "@/app/admin/(panel)/import/actions";

/**
 * Dosya yükleme ve seçenekler (şartname 21.6 adım 1, 21.8, 21.9).
 *
 * Panel formlarının ortak kabuğu yeniden kullanılır; bu adım yalnızca dosyayı
 * doğrular, hiçbir ürün yazılmaz. Yazma işlemi önizleme ekranındaki onaydan
 * sonra yapılır.
 */
const MODES = ["UPDATE_EXISTING", "SKIP_DUPLICATES", "CREATE_ONLY"] as const;

export function ImportUploadForm() {
  return (
    <FormSection
      title="Dosya Yükle"
      description={`XLSX veya CSV. En fazla ${MAX_IMPORT_MB} MB ve ${MAX_IMPORT_ROWS} satır. Yükleme sonrası önizleme gösterilir; onaylamadan hiçbir ürün kaydedilmez.`}
      submitLabel="Dosyayı doğrula"
      action={validateImportAction}
    >
      {(errors) => (
        <>
          <Field
            label="Ürün dosyası"
            required
            hint="Şablonu indirip doldurmanız önerilir."
            errors={errors?.file}
          >
            {(fieldProps) => (
              <input
                {...fieldProps}
                type="file"
                name="file"
                accept=".csv,.xlsx"
                className="w-full rounded border border-border bg-surface px-3 py-2 text-sm file:mr-3 file:rounded file:border-0 file:bg-surface-muted file:px-3 file:py-1.5 file:text-sm"
              />
            )}
          </Field>

          <SelectField
            name="mode"
            label="Tekrar kayıt davranışı"
            required
            defaultValue="UPDATE_EXISTING"
            hint={MODES.map(
              (mode) => `${DUPLICATE_MODE_LABELS[mode]}: ${DUPLICATE_MODE_HINTS[mode]}`,
            ).join(" · ")}
            errors={errors?.mode}
            options={MODES.map((mode) => ({ value: mode, label: DUPLICATE_MODE_LABELS[mode] }))}
          />

          <CheckboxField
            name="createMissingCategories"
            label="Bulunmayan kategorileri otomatik oluştur"
            hint="Yeni kategoriler pasif olarak oluşturulur; yayına almadan önce gözden geçirin. Kapalıysa eşleşmeyen kategori hata sayılır."
          />

          <CheckboxField
            name="createMissingBrands"
            label="Bulunmayan markaları otomatik oluştur"
            hint="Kapalıysa eşleşmeyen marka hata sayılır."
          />
        </>
      )}
    </FormSection>
  );
}
