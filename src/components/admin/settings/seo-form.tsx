"use client";

import { saveSeoSettings } from "@/app/admin/(panel)/settings/actions";
import { SelectField, TextAreaField, TextField } from "@/components/admin/field";
import { MediaPicker } from "@/components/admin/media-picker";
import { SettingsSection } from "@/components/admin/settings-section";
import { BUSINESS_TYPES } from "@/server/settings/schemas";

/** İşletme türü etiketleri; değerler schema.org karşılıklarıdır. */
const BUSINESS_TYPE_LABELS: Record<(typeof BUSINESS_TYPES)[number], string> = {
  HardwareStore: "Yapı market / nalbur",
  HomeGoodsStore: "Ev gereçleri mağazası",
  GardenStore: "Bahçe malzemeleri mağazası",
  ElectronicsStore: "Elektrik malzemeleri mağazası",
  FurnitureStore: "Mobilya mağazası",
  Store: "Diğer mağaza",
};

type SeoFormProps = {
  defaultSeoTitleTr: string;
  defaultSeoTitleEn: string;
  defaultSeoDescriptionTr: string;
  defaultSeoDescriptionEn: string;
  businessType: string;
  verificationGoogle: string;
  verificationBing: string;
  verificationYandex: string;
  socialShareImageMediaId: string | null;
};

export function SeoForm(props: SeoFormProps) {
  return (
    <SettingsSection
      title="SEO Ayarları"
      description="Arama motorlarında görünen varsayılan başlık ve açıklamalar."
      action={saveSeoSettings}
    >
      {(errors) => (
        <>
          <TextField
            name="defaultSeoTitleTr"
            label="Varsayılan site başlığı (Türkçe)"
            defaultValue={props.defaultSeoTitleTr}
            errors={errors?.defaultSeoTitleTr}
          />
          <TextField
            name="defaultSeoTitleEn"
            label="Varsayılan site başlığı (İngilizce)"
            defaultValue={props.defaultSeoTitleEn}
            errors={errors?.defaultSeoTitleEn}
          />
          <TextAreaField
            name="defaultSeoDescriptionTr"
            label="Varsayılan meta açıklama (Türkçe)"
            rows={2}
            defaultValue={props.defaultSeoDescriptionTr}
            errors={errors?.defaultSeoDescriptionTr}
          />
          <TextAreaField
            name="defaultSeoDescriptionEn"
            label="Varsayılan meta açıklama (İngilizce)"
            rows={2}
            defaultValue={props.defaultSeoDescriptionEn}
            errors={errors?.defaultSeoDescriptionEn}
          />

          <SelectField
            name="businessType"
            label="İşletme türü"
            hint="Arama motorlarına işletmenin türünü bildirir."
            defaultValue={props.businessType}
            errors={errors?.businessType}
            options={[
              { value: "", label: "Seçilmedi" },
              ...BUSINESS_TYPES.map((type) => ({
                value: type,
                label: BUSINESS_TYPE_LABELS[type],
              })),
            ]}
          />

          <MediaPicker
            name="socialShareImageMediaId"
            label="Sosyal paylaşım görseli"
            hint="Site bağlantısı paylaşıldığında görünen görsel."
            initialMediaId={props.socialShareImageMediaId}
          />

          <div className="grid gap-4 sm:grid-cols-3">
            <TextField
              name="verification.google"
              label="Google doğrulama kodu"
              defaultValue={props.verificationGoogle}
              errors={errors?.["siteVerificationCodes.google"]}
            />
            <TextField
              name="verification.bing"
              label="Bing doğrulama kodu"
              defaultValue={props.verificationBing}
              errors={errors?.["siteVerificationCodes.bing"]}
            />
            <TextField
              name="verification.yandex"
              label="Yandex doğrulama kodu"
              defaultValue={props.verificationYandex}
              errors={errors?.["siteVerificationCodes.yandex"]}
            />
          </div>
        </>
      )}
    </SettingsSection>
  );
}
