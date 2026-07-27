"use client";

import { saveBrandAction } from "@/app/admin/(panel)/brands/actions";
import { CheckboxField, TextAreaField, TextField } from "@/components/admin/field";
import { FormSection } from "@/components/admin/form-section";
import { MediaPicker } from "@/components/admin/media-picker";
import type { BrandDetail } from "@/server/brands/service";

/**
 * Marka ekleme/düzenleme formu (şartname 13.2).
 * Marka adı çevrilmez; yalnızca kısa açıklama iki dilde tutulur.
 */
type BrandFormProps = {
  brand: BrandDetail | null;
};

const NEW_BRAND: Omit<BrandDetail, "id"> = {
  name: "",
  slug: "",
  websiteUrl: null,
  descriptionTr: "",
  descriptionEn: "",
  logoMediaId: null,
  isActive: true,
  sortOrder: 0,
};

export function BrandForm({ brand }: BrandFormProps) {
  const values = brand ?? NEW_BRAND;

  return (
    <FormSection
      title={brand ? "Markayı Düzenle" : "Yeni Marka"}
      description="Markalar sayfasında ve ürün filtrelerinde kullanılır."
      submitLabel={brand ? "Değişiklikleri kaydet" : "Markayı oluştur"}
      action={saveBrandAction}
    >
      {(fieldErrors) => (
        <>
          {brand ? <input type="hidden" name="id" value={brand.id} /> : null}

          <div className="grid gap-4 md:grid-cols-2">
            <TextField
              name="name"
              label="Marka adı"
              required
              defaultValue={values.name}
              errors={fieldErrors?.name}
            />
            <TextField
              name="slug"
              label="Slug"
              hint="Boş bırakılırsa marka adından üretilir."
              defaultValue={values.slug}
              errors={fieldErrors?.slug}
            />
          </div>

          <TextField
            name="websiteUrl"
            type="url"
            label="Web sitesi bağlantısı"
            hint="İsteğe bağlı. https:// ile başlamalıdır."
            defaultValue={values.websiteUrl ?? ""}
            errors={fieldErrors?.websiteUrl}
          />

          <div className="grid gap-4 md:grid-cols-2">
            <TextAreaField
              name="descriptionTr"
              label="Türkçe kısa açıklama"
              defaultValue={values.descriptionTr}
              errors={fieldErrors?.descriptionTr}
            />
            <TextAreaField
              name="descriptionEn"
              label="İngilizce kısa açıklama"
              defaultValue={values.descriptionEn}
              errors={fieldErrors?.descriptionEn}
            />
          </div>

          <MediaPicker
            name="logoMediaId"
            label="Marka logosu"
            hint="Markalar sayfasında gösterilir."
            initialMediaId={values.logoMediaId}
          />

          <div className="grid gap-4 md:grid-cols-2">
            <CheckboxField name="isActive" label="Aktif" defaultChecked={values.isActive} />
            <TextField
              name="sortOrder"
              type="number"
              label="Sıralama"
              hint="Küçük değer önce gösterilir."
              defaultValue={String(values.sortOrder)}
              errors={fieldErrors?.sortOrder}
            />
          </div>
        </>
      )}
    </FormSection>
  );
}
