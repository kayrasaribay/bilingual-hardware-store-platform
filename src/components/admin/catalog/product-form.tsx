"use client";

import { useState } from "react";

import { saveProductAction } from "@/app/admin/(panel)/products/actions";
import {
  CheckboxField,
  Field,
  SelectField,
  TextAreaField,
  TextField,
  inputClassName,
} from "@/components/admin/field";
import { FormSection } from "@/components/admin/form-section";
import { slugify } from "@/lib/slug";
import {
  PUBLICATION_STATUSES,
  PUBLICATION_STATUS_LABELS,
  SALES_UNITS,
  SALES_UNIT_LABELS,
  STOCK_STATUSES,
  STOCK_STATUS_LABELS,
} from "@/server/products/schemas";
import type { ProductDetail } from "@/server/products/service";

import { ProductImagesField } from "./product-images-field";
import { ProductSpecificationsField } from "./product-specifications-field";

/**
 * Ürün ekleme/düzenleme formu (şartname 18.4).
 *
 * Bölümler şartnamedeki düzenleme sekmelerini izler: genel bilgiler,
 * Türkçe içerik, İngilizce içerik, görseller, teknik bilgiler, SEO ve
 * yayın durumu. Fiyat alanı bilinçli olarak yoktur (şartname 3.3).
 */
type ProductFormProps = {
  product: ProductDetail | null;
  categoryOptions: { id: string; name: string }[];
  brandOptions: { id: string; name: string }[];
};

const NEW_PRODUCT: Omit<ProductDetail, "id" | "publishedAt"> = {
  nameTr: "",
  nameEn: "",
  slugTr: "",
  slugEn: "",
  categoryId: "",
  brandId: null,
  sku: null,
  externalId: null,
  stockStatus: "CONTACT_US",
  salesUnit: "PIECE",
  customUnitTr: null,
  customUnitEn: null,
  shortDescriptionTr: "",
  shortDescriptionEn: "",
  descriptionTr: "",
  descriptionEn: "",
  usageAreasTr: [],
  usageAreasEn: [],
  seoTitleTr: "",
  seoTitleEn: "",
  seoDescriptionTr: "",
  seoDescriptionEn: "",
  images: [],
  specifications: [],
  isFeatured: false,
  isActive: true,
  publicationStatus: "DRAFT",
  sortOrder: 0,
};

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="rounded border border-border p-4">
      <legend className="px-1 text-sm font-semibold">{title}</legend>
      <div className="mt-2 space-y-4">{children}</div>
    </fieldset>
  );
}

export function ProductForm({ product, categoryOptions, brandOptions }: ProductFormProps) {
  const values = product ?? NEW_PRODUCT;

  // Slug alanları, yönetici bunlara elle dokunmadığı sürece addan üretilir
  // (kullanıcı slug'ı değiştirdiyse ad değişikliği üzerine yazmaz).
  const [slugTr, setSlugTr] = useState(values.slugTr);
  const [slugEn, setSlugEn] = useState(values.slugEn);
  const [slugTrTouched, setSlugTrTouched] = useState(values.slugTr !== "");
  const [slugEnTouched, setSlugEnTouched] = useState(values.slugEn !== "");
  const [salesUnit, setSalesUnit] = useState(values.salesUnit);

  return (
    <FormSection
      title={product ? "Ürünü Düzenle" : "Yeni Ürün"}
      description="Ürün içeriği sitede iki dilde göründüğü için her iki dilde ad zorunludur. Fiyat bilgisi tutulmaz."
      submitLabel={product ? "Değişiklikleri kaydet" : "Ürünü oluştur"}
      action={saveProductAction}
    >
      {(fieldErrors) => (
        <>
          {product ? <input type="hidden" name="id" value={product.id} /> : null}

          <Group title="Genel bilgiler">
            <div className="grid gap-4 md:grid-cols-2">
              <TextField
                name="nameTr"
                label="Türkçe ad"
                required
                defaultValue={values.nameTr}
                errors={fieldErrors?.nameTr}
                onChange={(event) => {
                  if (!slugTrTouched) {
                    setSlugTr(slugify(event.target.value));
                  }
                }}
              />
              <TextField
                name="nameEn"
                label="İngilizce ad"
                required
                defaultValue={values.nameEn}
                errors={fieldErrors?.nameEn}
                onChange={(event) => {
                  if (!slugEnTouched) {
                    setSlugEn(slugify(event.target.value));
                  }
                }}
              />

              <Field
                label="Türkçe slug"
                hint="Addan üretilir; elle değiştirebilirsiniz."
                errors={fieldErrors?.slugTr}
              >
                {(fieldProps) => (
                  <input
                    {...fieldProps}
                    type="text"
                    name="slugTr"
                    value={slugTr}
                    onChange={(event) => {
                      setSlugTrTouched(true);
                      setSlugTr(event.target.value);
                    }}
                    className={inputClassName}
                  />
                )}
              </Field>

              <Field
                label="İngilizce slug"
                hint="Addan üretilir; elle değiştirebilirsiniz."
                errors={fieldErrors?.slugEn}
              >
                {(fieldProps) => (
                  <input
                    {...fieldProps}
                    type="text"
                    name="slugEn"
                    value={slugEn}
                    onChange={(event) => {
                      setSlugEnTouched(true);
                      setSlugEn(event.target.value);
                    }}
                    className={inputClassName}
                  />
                )}
              </Field>

              <SelectField
                name="categoryId"
                label="Kategori"
                required
                defaultValue={values.categoryId}
                errors={fieldErrors?.categoryId}
                options={[
                  { value: "", label: "— Kategori seçin —" },
                  ...categoryOptions.map((option) => ({ value: option.id, label: option.name })),
                ]}
              />
              <SelectField
                name="brandId"
                label="Marka"
                hint="İsteğe bağlı."
                defaultValue={values.brandId ?? ""}
                errors={fieldErrors?.brandId}
                options={[
                  { value: "", label: "— Marka yok —" },
                  ...brandOptions.map((option) => ({ value: option.id, label: option.name })),
                ]}
              />
            </div>
          </Group>

          <Group title="Stok ve tanımlayıcılar">
            <div className="grid gap-4 md:grid-cols-2">
              <SelectField
                name="stockStatus"
                label="Stok durumu"
                required
                hint="Stok adedi tutulmaz."
                defaultValue={values.stockStatus}
                errors={fieldErrors?.stockStatus}
                options={STOCK_STATUSES.map((value) => ({
                  value,
                  label: STOCK_STATUS_LABELS[value],
                }))}
              />
              <SelectField
                name="salesUnit"
                label="Satış birimi"
                required
                defaultValue={values.salesUnit}
                errors={fieldErrors?.salesUnit}
                onChange={(event) => setSalesUnit(event.target.value as typeof salesUnit)}
                options={SALES_UNITS.map((value) => ({ value, label: SALES_UNIT_LABELS[value] }))}
              />

              {salesUnit === "OTHER" ? (
                <>
                  <TextField
                    name="customUnitTr"
                    label="Özel birim (Türkçe)"
                    required
                    defaultValue={values.customUnitTr ?? ""}
                    errors={fieldErrors?.customUnitTr}
                  />
                  <TextField
                    name="customUnitEn"
                    label="Özel birim (İngilizce)"
                    required
                    defaultValue={values.customUnitEn ?? ""}
                    errors={fieldErrors?.customUnitEn}
                  />
                </>
              ) : null}

              <TextField
                name="sku"
                label="Ürün kodu (SKU)"
                hint="İsteğe bağlı, benzersiz olmalıdır."
                defaultValue={values.sku ?? ""}
                errors={fieldErrors?.sku}
              />
              <TextField
                name="externalId"
                label="Harici ürün kodu"
                hint="İsteğe bağlı, benzersiz olmalıdır."
                defaultValue={values.externalId ?? ""}
                errors={fieldErrors?.externalId}
              />
            </div>
          </Group>

          <Group title="Türkçe içerik">
            <TextAreaField
              name="shortDescriptionTr"
              label="Kısa açıklama"
              hint="Yayına almak için zorunludur."
              defaultValue={values.shortDescriptionTr}
              errors={fieldErrors?.shortDescriptionTr}
            />
            <TextAreaField
              name="descriptionTr"
              label="Detaylı açıklama"
              rows={5}
              defaultValue={values.descriptionTr}
              errors={fieldErrors?.descriptionTr}
            />
            <TextAreaField
              name="usageAreasTr"
              label="Kullanım alanları"
              hint="Her satıra bir madde yazın."
              defaultValue={values.usageAreasTr.join("\n")}
              errors={fieldErrors?.usageAreasTr}
            />
          </Group>

          <Group title="İngilizce içerik">
            <TextAreaField
              name="shortDescriptionEn"
              label="Kısa açıklama"
              hint="Yayına almak için zorunludur."
              defaultValue={values.shortDescriptionEn}
              errors={fieldErrors?.shortDescriptionEn}
            />
            <TextAreaField
              name="descriptionEn"
              label="Detaylı açıklama"
              rows={5}
              defaultValue={values.descriptionEn}
              errors={fieldErrors?.descriptionEn}
            />
            <TextAreaField
              name="usageAreasEn"
              label="Kullanım alanları"
              hint="Her satıra bir madde yazın."
              defaultValue={values.usageAreasEn.join("\n")}
              errors={fieldErrors?.usageAreasEn}
            />
          </Group>

          <Group title="Görseller">
            <ProductImagesField initialImages={values.images} errors={fieldErrors?.images} />
          </Group>

          <Group title="Teknik bilgiler">
            <ProductSpecificationsField
              initialSpecifications={values.specifications}
              fieldErrors={fieldErrors}
            />
          </Group>

          <Group title="SEO">
            <div className="grid gap-4 md:grid-cols-2">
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
          </Group>

          <Group title="Yayın durumu">
            <div className="grid gap-4 md:grid-cols-2">
              <SelectField
                name="publicationStatus"
                label="Durum"
                hint="Yayına almak için her iki dilde ad ve kısa açıklama gerekir."
                defaultValue={values.publicationStatus}
                errors={fieldErrors?.publicationStatus}
                options={PUBLICATION_STATUSES.map((value) => ({
                  value,
                  label: PUBLICATION_STATUS_LABELS[value],
                }))}
              />
              <TextField
                name="sortOrder"
                type="number"
                label="Sıralama"
                hint="Küçük değer önce gösterilir."
                defaultValue={String(values.sortOrder)}
                errors={fieldErrors?.sortOrder}
              />
              <CheckboxField name="isActive" label="Aktif" defaultChecked={values.isActive} />
              <CheckboxField
                name="isFeatured"
                label="Öne çıkan ürün"
                defaultChecked={values.isFeatured}
              />
            </div>
          </Group>
        </>
      )}
    </FormSection>
  );
}
