import { CompanyForm } from "@/components/admin/settings/company-form";
import { ContactForm } from "@/components/admin/settings/contact-form";
import { HeroForm } from "@/components/admin/settings/hero-form";
import { SeoForm } from "@/components/admin/settings/seo-form";
import { ServiceAreaForm } from "@/components/admin/settings/service-area-form";
import { SocialForm } from "@/components/admin/settings/social-form";
import { ThemeForm } from "@/components/admin/settings/theme-form";
import { WorkingHoursForm } from "@/components/admin/settings/working-hours-form";
import { HomepageFeaturesForm } from "@/components/admin/settings/homepage-features-form";
import { StorePhotosForm } from "@/components/admin/settings/store-photos-form";
import { WhatsappForm } from "@/components/admin/settings/whatsapp-form";
import { FormNotificationForm } from "@/components/admin/settings/form-notification-form";
import { env } from "@/lib/env";
import { productPath } from "@/lib/routes";
import { requireAdmin } from "@/server/auth/session";
import { listHomepageFeatures, listStorePhotos } from "@/server/homepage/service";
import { parseFormSettings } from "@/server/settings/form-schemas";
import { parseWhatsappSettings } from "@/server/settings/whatsapp-schemas";
import { siteVerificationCodesSchema } from "@/server/settings/schemas";
import { getSiteSettingsView } from "@/server/settings/service";

export const metadata = {
  title: "Site Ayarları",
};

/** Ayarlar her açılışta veritabanından okunur. */
export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  await requireAdmin();

  const [{ settings, tr, en, openingHours, socialLinks }, features, photos] = await Promise.all([
    getSiteSettingsView(),
    listHomepageFeatures(),
    listStorePhotos(),
  ]);

  const whatsapp = parseWhatsappSettings(settings.whatsappSettings);
  const formSettings = parseFormSettings(settings.formSettings);
  const verification = siteVerificationCodesSchema.safeParse(settings.siteVerificationCodes);
  const codes = verification.success
    ? verification.data
    : { google: null, bing: null, yandex: null };

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-xl font-semibold">Site Ayarları</h1>
        <p className="mt-1 text-sm text-foreground-muted">
          Buradaki bilgiler halka açık sitede kullanılır. Her bölüm ayrı kaydedilir.
        </p>
      </header>

      <CompanyForm
        companyName={settings.companyName}
        companyShortName={settings.companyShortName}
        taxInfo={settings.taxInfo ?? ""}
        shortDescriptionTr={tr.shortDescription}
        shortDescriptionEn={en.shortDescription}
      />

      <ContactForm
        phone={settings.phone}
        secondaryPhone={settings.secondaryPhone ?? ""}
        whatsappNumber={settings.whatsappNumber}
        email={settings.email}
        notificationEmails={settings.notificationEmails.join("\n")}
        address={settings.address}
        mapEmbedUrl={settings.mapEmbedUrl ?? ""}
        mapPlaceUrl={settings.mapPlaceUrl ?? ""}
        latitude={settings.latitude === null ? "" : String(settings.latitude)}
        longitude={settings.longitude === null ? "" : String(settings.longitude)}
      />

      <WorkingHoursForm openingHours={openingHours} />

      <ServiceAreaForm
        primaryLocation={settings.primaryLocation}
        serviceAreas={settings.serviceAreas.join("\n")}
        serviceAreaDescriptionTr={tr.serviceAreaDescription}
        serviceAreaDescriptionEn={en.serviceAreaDescription}
      />

      <SocialForm socialLinks={socialLinks} />

      <ThemeForm
        primaryColor={settings.primaryColor}
        secondaryColor={settings.secondaryColor}
        logoVariant={settings.logoVariant}
        logoMediaId={settings.logoMediaId}
        faviconMediaId={settings.faviconMediaId}
        defaultProductImageMediaId={settings.defaultProductImageMediaId}
      />

      <SeoForm
        defaultSeoTitleTr={tr.defaultSeoTitle}
        defaultSeoTitleEn={en.defaultSeoTitle}
        defaultSeoDescriptionTr={tr.defaultSeoDescription}
        defaultSeoDescriptionEn={en.defaultSeoDescription}
        businessType={settings.businessType ?? ""}
        verificationGoogle={codes.google ?? ""}
        verificationBing={codes.bing ?? ""}
        verificationYandex={codes.yandex ?? ""}
        socialShareImageMediaId={settings.socialShareImageMediaId}
      />

      <HeroForm
        heroImageMediaId={settings.heroImageMediaId}
        heroImageAltTr={tr.heroImageAlt}
        heroImageAltEn={en.heroImageAlt}
        heroTitleTr={tr.heroTitle}
        heroTitleEn={en.heroTitle}
        heroDescriptionTr={tr.heroDescription}
        heroDescriptionEn={en.heroDescription}
        heroPrimaryButtonTextTr={tr.heroPrimaryButtonText}
        heroPrimaryButtonTextEn={en.heroPrimaryButtonText}
        heroSecondaryButtonTextTr={tr.heroSecondaryButtonText}
        heroSecondaryButtonTextEn={en.heroSecondaryButtonText}
      />

      <HomepageFeaturesForm features={features} />

      <StorePhotosForm photos={photos} />

      <FormNotificationForm settings={formSettings} />

      <WhatsappForm
        productMessageTemplateTr={whatsapp.productMessageTemplateTr}
        productMessageTemplateEn={whatsapp.productMessageTemplateEn}
        includeProductUrl={whatsapp.includeProductUrl}
        includeSku={whatsapp.includeSku}
        sampleProductUrl={`${env.APP_URL}${productPath("tr", "kategori", "ornek-urun")}`}
      />
    </div>
  );
}
