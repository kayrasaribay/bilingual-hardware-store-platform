"use client";

import { saveCompanySettings } from "@/app/admin/(panel)/settings/actions";
import { TextAreaField, TextField } from "@/components/admin/field";
import { SettingsSection } from "@/components/admin/settings-section";

type CompanyFormProps = {
  companyName: string;
  companyShortName: string;
  taxInfo: string;
  shortDescriptionTr: string;
  shortDescriptionEn: string;
};

export function CompanyForm(props: CompanyFormProps) {
  return (
    <SettingsSection
      title="Firma Bilgileri"
      description="Site genelinde görünen firma adı ve tanıtım metinleri."
      action={saveCompanySettings}
    >
      {(errors) => (
        <>
          <TextField
            name="companyName"
            label="Firma adı"
            required
            defaultValue={props.companyName}
            errors={errors?.companyName}
          />
          <TextField
            name="companyShortName"
            label="Kısa ad"
            hint="Dar alanlarda firma adı yerine kullanılır."
            defaultValue={props.companyShortName}
            errors={errors?.companyShortName}
          />
          <TextAreaField
            name="taxInfo"
            label="Vergi veya resmi bilgiler"
            hint="İsteğe bağlı. Örnek: vergi dairesi, vergi numarası, ticaret sicil no."
            rows={2}
            defaultValue={props.taxInfo}
            errors={errors?.taxInfo}
          />
          <TextAreaField
            name="shortDescriptionTr"
            label="Kısa tanıtım (Türkçe)"
            defaultValue={props.shortDescriptionTr}
            errors={errors?.shortDescriptionTr}
          />
          <TextAreaField
            name="shortDescriptionEn"
            label="Kısa tanıtım (İngilizce)"
            defaultValue={props.shortDescriptionEn}
            errors={errors?.shortDescriptionEn}
          />
        </>
      )}
    </SettingsSection>
  );
}
