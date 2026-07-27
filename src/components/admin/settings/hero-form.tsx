"use client";

import { saveHeroSettings } from "@/app/admin/(panel)/settings/actions";
import { TextAreaField, TextField } from "@/components/admin/field";
import { SettingsSection } from "@/components/admin/settings-section";

type HeroFormProps = {
  heroTitleTr: string;
  heroTitleEn: string;
  heroDescriptionTr: string;
  heroDescriptionEn: string;
  heroPrimaryButtonTextTr: string;
  heroPrimaryButtonTextEn: string;
  heroSecondaryButtonTextTr: string;
  heroSecondaryButtonTextEn: string;
};

export function HeroForm(props: HeroFormProps) {
  return (
    <SettingsSection
      title="Ana Sayfa Tanıtım Alanı"
      description="Ana sayfanın en üstünde görünen başlık, açıklama ve buton metinleri."
      action={saveHeroSettings}
    >
      {(errors) => (
        <>
          <TextField
            name="heroTitleTr"
            label="Başlık (Türkçe)"
            defaultValue={props.heroTitleTr}
            errors={errors?.heroTitleTr}
          />
          <TextField
            name="heroTitleEn"
            label="Başlık (İngilizce)"
            defaultValue={props.heroTitleEn}
            errors={errors?.heroTitleEn}
          />
          <TextAreaField
            name="heroDescriptionTr"
            label="Açıklama (Türkçe)"
            rows={2}
            defaultValue={props.heroDescriptionTr}
            errors={errors?.heroDescriptionTr}
          />
          <TextAreaField
            name="heroDescriptionEn"
            label="Açıklama (İngilizce)"
            rows={2}
            defaultValue={props.heroDescriptionEn}
            errors={errors?.heroDescriptionEn}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              name="heroPrimaryButtonTextTr"
              label="Birincil buton metni (Türkçe)"
              defaultValue={props.heroPrimaryButtonTextTr}
              errors={errors?.heroPrimaryButtonTextTr}
            />
            <TextField
              name="heroPrimaryButtonTextEn"
              label="Birincil buton metni (İngilizce)"
              defaultValue={props.heroPrimaryButtonTextEn}
              errors={errors?.heroPrimaryButtonTextEn}
            />
            <TextField
              name="heroSecondaryButtonTextTr"
              label="İkincil buton metni (Türkçe)"
              defaultValue={props.heroSecondaryButtonTextTr}
              errors={errors?.heroSecondaryButtonTextTr}
            />
            <TextField
              name="heroSecondaryButtonTextEn"
              label="İkincil buton metni (İngilizce)"
              defaultValue={props.heroSecondaryButtonTextEn}
              errors={errors?.heroSecondaryButtonTextEn}
            />
          </div>
        </>
      )}
    </SettingsSection>
  );
}
