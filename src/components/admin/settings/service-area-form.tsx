"use client";

import { saveServiceAreaSettings } from "@/app/admin/(panel)/settings/actions";
import { TextAreaField, TextField } from "@/components/admin/field";
import { SettingsSection } from "@/components/admin/settings-section";

type ServiceAreaFormProps = {
  primaryLocation: string;
  serviceAreas: string;
  serviceAreaDescriptionTr: string;
  serviceAreaDescriptionEn: string;
};

export function ServiceAreaForm(props: ServiceAreaFormProps) {
  return (
    <SettingsSection
      title="Hizmet Bölgesi"
      description="Mağazanın bulunduğu yer ve hizmet verdiği yakın bölgeler."
      action={saveServiceAreaSettings}
    >
      {(errors) => (
        <>
          <TextField
            name="primaryLocation"
            label="Birincil şehir veya ilçe"
            defaultValue={props.primaryLocation}
            errors={errors?.primaryLocation}
          />
          <TextAreaField
            name="serviceAreas"
            label="Yakın hizmet bölgeleri"
            hint="Her satıra bir bölge yazın."
            rows={4}
            defaultValue={props.serviceAreas}
            errors={errors?.serviceAreas}
          />
          <TextAreaField
            name="serviceAreaDescriptionTr"
            label="Hizmet bölgesi açıklaması (Türkçe)"
            defaultValue={props.serviceAreaDescriptionTr}
            errors={errors?.serviceAreaDescriptionTr}
          />
          <TextAreaField
            name="serviceAreaDescriptionEn"
            label="Hizmet bölgesi açıklaması (İngilizce)"
            defaultValue={props.serviceAreaDescriptionEn}
            errors={errors?.serviceAreaDescriptionEn}
          />
        </>
      )}
    </SettingsSection>
  );
}
