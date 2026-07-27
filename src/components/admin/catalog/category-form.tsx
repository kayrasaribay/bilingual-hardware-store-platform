"use client";

import { saveCategoryAction } from "@/app/admin/(panel)/categories/actions";
import { CheckboxField, SelectField, TextAreaField, TextField } from "@/components/admin/field";
import { FormSection } from "@/components/admin/form-section";
import { MediaPicker } from "@/components/admin/media-picker";
import type { CategoryDetail, ParentOption } from "@/server/categories/service";

/**
 * Kategori ekleme/düzenleme formu (şartname 18.5, 20.2).
 *
 * Türkçe ve İngilizce alanlar ayrı bloklarda gösterilir. Doğrulama ve kayıt
 * sunucu eyleminde yapılır; burada yalnızca alanlar tanımlanır.
 */
type CategoryFormProps = {
  category: CategoryDetail | null;
  parentOptions: ParentOption[];
};

const NEW_CATEGORY: Omit<CategoryDetail, "id"> = {
  nameTr: "",
  nameEn: "",
  slugTr: "",
  slugEn: "",
  parentId: null,
  shortDescriptionTr: "",
  shortDescriptionEn: "",
  seoTitleTr: "",
  seoTitleEn: "",
  seoDescriptionTr: "",
  seoDescriptionEn: "",
  imageMediaId: null,
  isActive: true,
  showOnHome: false,
  sortOrder: 0,
};

export function CategoryForm({ category, parentOptions }: CategoryFormProps) {
  const values = category ?? NEW_CATEGORY;

  return (
    <FormSection
      title={category ? "Kategoriyi Düzenle" : "Yeni Kategori"}
      description="Kategori içeriği halka açık sitede iki dilde göründüğü için her iki dilde ad zorunludur."
      submitLabel={category ? "Değişiklikleri kaydet" : "Kategoriyi oluştur"}
      action={saveCategoryAction}
    >
      {(fieldErrors) => (
        <>
          {category ? <input type="hidden" name="id" value={category.id} /> : null}

          <div className="grid gap-4 md:grid-cols-2">
            <TextField
              name="nameTr"
              label="Türkçe ad"
              required
              defaultValue={values.nameTr}
              errors={fieldErrors?.nameTr}
            />
            <TextField
              name="nameEn"
              label="İngilizce ad"
              required
              defaultValue={values.nameEn}
              errors={fieldErrors?.nameEn}
            />
            <TextField
              name="slugTr"
              label="Türkçe slug"
              hint="Boş bırakılırsa Türkçe addan üretilir."
              defaultValue={values.slugTr}
              errors={fieldErrors?.slugTr}
            />
            <TextField
              name="slugEn"
              label="İngilizce slug"
              hint="Boş bırakılırsa İngilizce addan üretilir."
              defaultValue={values.slugEn}
              errors={fieldErrors?.slugEn}
            />
          </div>

          <SelectField
            name="parentId"
            label="Ana kategori"
            hint="Boş bırakılırsa üst seviye kategori olur. En fazla iki seviye desteklenir."
            defaultValue={values.parentId ?? ""}
            errors={fieldErrors?.parentId}
            options={[
              { value: "", label: "— Üst seviye kategori —" },
              ...parentOptions.map((option) => ({ value: option.id, label: option.name })),
            ]}
          />

          <div className="grid gap-4 md:grid-cols-2">
            <TextAreaField
              name="shortDescriptionTr"
              label="Türkçe kısa açıklama"
              defaultValue={values.shortDescriptionTr}
              errors={fieldErrors?.shortDescriptionTr}
            />
            <TextAreaField
              name="shortDescriptionEn"
              label="İngilizce kısa açıklama"
              defaultValue={values.shortDescriptionEn}
              errors={fieldErrors?.shortDescriptionEn}
            />
            <TextField
              name="seoTitleTr"
              label="Türkçe SEO başlığı"
              defaultValue={values.seoTitleTr}
              errors={fieldErrors?.seoTitleTr}
            />
            <TextField
              name="seoTitleEn"
              label="İngilizce SEO başlığı"
              defaultValue={values.seoTitleEn}
              errors={fieldErrors?.seoTitleEn}
            />
            <TextAreaField
              name="seoDescriptionTr"
              label="Türkçe SEO açıklaması"
              defaultValue={values.seoDescriptionTr}
              errors={fieldErrors?.seoDescriptionTr}
            />
            <TextAreaField
              name="seoDescriptionEn"
              label="İngilizce SEO açıklaması"
              defaultValue={values.seoDescriptionEn}
              errors={fieldErrors?.seoDescriptionEn}
            />
          </div>

          <MediaPicker
            name="imageMediaId"
            label="Kategori görseli"
            hint="Katalog ve ana sayfa kartlarında kullanılır."
            initialMediaId={values.imageMediaId}
          />

          <div className="grid gap-4 md:grid-cols-3">
            <CheckboxField name="isActive" label="Aktif" defaultChecked={values.isActive} />
            <CheckboxField
              name="showOnHome"
              label="Ana sayfada göster"
              defaultChecked={values.showOnHome}
            />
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
