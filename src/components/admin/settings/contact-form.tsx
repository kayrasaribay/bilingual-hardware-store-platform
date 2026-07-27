"use client";

import { saveContactSettings } from "@/app/admin/(panel)/settings/actions";
import { TextAreaField, TextField } from "@/components/admin/field";
import { SettingsSection } from "@/components/admin/settings-section";

type ContactFormProps = {
  phone: string;
  secondaryPhone: string;
  whatsappNumber: string;
  email: string;
  notificationEmails: string;
  address: string;
  mapEmbedUrl: string;
  mapPlaceUrl: string;
  latitude: string;
  longitude: string;
};

export function ContactForm(props: ContactFormProps) {
  return (
    <SettingsSection
      title="İletişim Bilgileri"
      description="Telefon, WhatsApp, adres ve harita bilgileri."
      action={saveContactSettings}
    >
      {(errors) => (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              name="phone"
              label="Telefon"
              defaultValue={props.phone}
              errors={errors?.phone}
            />
            <TextField
              name="secondaryPhone"
              label="İkinci telefon"
              defaultValue={props.secondaryPhone}
              errors={errors?.secondaryPhone}
            />
            <TextField
              name="whatsappNumber"
              label="WhatsApp numarası"
              defaultValue={props.whatsappNumber}
              errors={errors?.whatsappNumber}
            />
            <TextField
              name="email"
              type="email"
              label="E-posta"
              defaultValue={props.email}
              errors={errors?.email}
            />
          </div>

          <TextAreaField
            name="notificationEmails"
            label="Bildirim e-posta adresleri"
            hint="Her satıra bir adres yazın. Form talepleri bu adreslere gönderilir."
            defaultValue={props.notificationEmails}
            errors={errors?.notificationEmails}
          />

          <TextAreaField
            name="address"
            label="Adres"
            defaultValue={props.address}
            errors={errors?.address}
          />

          <TextField
            name="mapPlaceUrl"
            type="url"
            label="Google Maps bağlantısı"
            hint="Yol tarifi butonunda kullanılır."
            defaultValue={props.mapPlaceUrl}
            errors={errors?.mapPlaceUrl}
          />
          <TextField
            name="mapEmbedUrl"
            type="url"
            label="Harita gömme adresi"
            hint="İletişim sayfasındaki gömülü harita için."
            defaultValue={props.mapEmbedUrl}
            errors={errors?.mapEmbedUrl}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              name="latitude"
              label="Enlem"
              hint="İsteğe bağlı. Örnek: 36.6213"
              defaultValue={props.latitude}
              errors={errors?.latitude}
            />
            <TextField
              name="longitude"
              label="Boylam"
              hint="İsteğe bağlı. Örnek: 29.1164"
              defaultValue={props.longitude}
              errors={errors?.longitude}
            />
          </div>
        </>
      )}
    </SettingsSection>
  );
}
