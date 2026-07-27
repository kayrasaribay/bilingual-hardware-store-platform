"use client";

import { saveThemeSettings } from "@/app/admin/(panel)/settings/actions";
import { SelectField, TextField } from "@/components/admin/field";
import { MediaPicker } from "@/components/admin/media-picker";
import { SettingsSection } from "@/components/admin/settings-section";

type ThemeFormProps = {
  primaryColor: string;
  secondaryColor: string;
  logoVariant: string;
  logoMediaId: string | null;
  faviconMediaId: string | null;
  defaultProductImageMediaId: string | null;
};

export function ThemeForm(props: ThemeFormProps) {
  return (
    <SettingsSection
      title="Tema ve Marka Görünümü"
      description="Site renkleri, logo ve varsayılan görseller."
      action={saveThemeSettings}
    >
      {(errors) => (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              name="primaryColor"
              type="color"
              label="Ana vurgu rengi"
              defaultValue={props.primaryColor}
              errors={errors?.primaryColor}
            />
            <TextField
              name="secondaryColor"
              type="color"
              label="İkincil renk"
              defaultValue={props.secondaryColor}
              errors={errors?.secondaryColor}
            />
          </div>

          <SelectField
            name="logoVariant"
            label="Logo türü"
            hint="Logonuz koyu renkliyse koyu, açık renkliyse açık seçin."
            defaultValue={props.logoVariant}
            errors={errors?.logoVariant}
            options={[
              { value: "DARK", label: "Koyu logo (açık zeminde kullanılır)" },
              { value: "LIGHT", label: "Açık logo (koyu zeminde kullanılır)" },
            ]}
          />

          <MediaPicker
            name="logoMediaId"
            label="Logo"
            hint="Yüklenmezse firma adı metin olarak gösterilir."
            initialMediaId={props.logoMediaId}
          />
          <MediaPicker
            name="faviconMediaId"
            label="Favicon"
            hint="Tarayıcı sekmesinde görünen küçük simge."
            initialMediaId={props.faviconMediaId}
          />
          <MediaPicker
            name="defaultProductImageMediaId"
            label="Varsayılan ürün görseli"
            hint="Görseli olmayan ürünlerde kullanılır."
            initialMediaId={props.defaultProductImageMediaId}
          />
        </>
      )}
    </SettingsSection>
  );
}
