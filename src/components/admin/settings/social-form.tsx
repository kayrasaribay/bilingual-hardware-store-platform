"use client";

import { saveSocialSettings } from "@/app/admin/(panel)/settings/actions";
import { TextField } from "@/components/admin/field";
import { SettingsSection } from "@/components/admin/settings-section";
import type { SocialLinks } from "@/server/settings/schemas";

/** Panelde sabit üç ek bağlantı satırı gösterilir. */
const OTHER_SLOTS = [0, 1, 2];

export function SocialForm({ socialLinks }: { socialLinks: SocialLinks }) {
  return (
    <SettingsSection
      title="Sosyal Medya"
      description="Boş bırakılan bağlantılar sitede gösterilmez."
      action={saveSocialSettings}
    >
      {(errors) => (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              name="instagram"
              type="url"
              label="Instagram"
              defaultValue={socialLinks.instagram ?? ""}
              errors={errors?.["socialLinks.instagram"]}
            />
            <TextField
              name="facebook"
              type="url"
              label="Facebook"
              defaultValue={socialLinks.facebook ?? ""}
              errors={errors?.["socialLinks.facebook"]}
            />
            <TextField
              name="youtube"
              type="url"
              label="YouTube"
              defaultValue={socialLinks.youtube ?? ""}
              errors={errors?.["socialLinks.youtube"]}
            />
            <TextField
              name="linkedin"
              type="url"
              label="LinkedIn"
              defaultValue={socialLinks.linkedin ?? ""}
              errors={errors?.["socialLinks.linkedin"]}
            />
          </div>

          <div className="space-y-3">
            <p className="text-sm font-medium">Diğer bağlantılar</p>
            {OTHER_SLOTS.map((index) => (
              <div key={index} className="grid gap-3 sm:grid-cols-[1fr_2fr]">
                <TextField
                  name={`other.${index}.label`}
                  label={`${index + 1}. bağlantı adı`}
                  defaultValue={socialLinks.other[index]?.label ?? ""}
                  errors={errors?.[`socialLinks.other.${index}.label`]}
                />
                <TextField
                  name={`other.${index}.url`}
                  type="url"
                  label={`${index + 1}. bağlantı adresi`}
                  defaultValue={socialLinks.other[index]?.url ?? ""}
                  errors={errors?.[`socialLinks.other.${index}.url`]}
                />
              </div>
            ))}
          </div>
        </>
      )}
    </SettingsSection>
  );
}
