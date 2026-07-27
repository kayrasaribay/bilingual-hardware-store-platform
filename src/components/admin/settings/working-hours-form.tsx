"use client";

import { useState } from "react";

import { saveWorkingHoursSettings } from "@/app/admin/(panel)/settings/actions";
import { inputClassName } from "@/components/admin/field";
import { SettingsSection } from "@/components/admin/settings-section";
import type { OpeningHours } from "@/server/settings/opening-hours";
import { WEEK_DAY_LABELS, WEEK_DAYS, type WeekDay } from "@/server/settings/opening-hours";

/**
 * Haftalık çalışma programı düzenleyicisi (şartname 15.3).
 * Gün kapalı işaretlendiğinde saat alanları devre dışı kalır.
 */
export function WorkingHoursForm({ openingHours }: { openingHours: OpeningHours }) {
  const [closedDays, setClosedDays] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(WEEK_DAYS.map((day) => [day, openingHours[day]?.isClosed ?? true])),
  );

  return (
    <SettingsSection
      title="Çalışma Saatleri"
      description="Kapalı günleri işaretleyin, açık günler için saat girin."
      action={saveWorkingHoursSettings}
    >
      {(errors) => (
        <>
          <div className="space-y-3">
            {WEEK_DAYS.map((day) => (
              <DayRow
                key={day}
                day={day}
                value={openingHours[day]}
                isClosed={closedDays[day] ?? true}
                onClosedChange={(isClosed) =>
                  setClosedDays((current) => ({ ...current, [day]: isClosed }))
                }
                errors={errors?.[`openingHours.${day}`]}
              />
            ))}
          </div>

          {errors?.openingHours ? (
            <p className="text-sm text-red-700">{errors.openingHours.join(" ")}</p>
          ) : null}
        </>
      )}
    </SettingsSection>
  );
}

type DayRowProps = {
  day: WeekDay;
  value: OpeningHours[WeekDay];
  isClosed: boolean;
  onClosedChange: (isClosed: boolean) => void;
  errors?: string[];
};

function DayRow({ day, value, isClosed, onClosedChange, errors }: DayRowProps) {
  const label = WEEK_DAY_LABELS[day];

  return (
    <fieldset className="rounded border border-border p-3">
      <legend className="px-1 text-sm font-medium">{label}</legend>

      <div className="flex flex-wrap items-end gap-3">
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            name={`${day}.isClosed`}
            defaultChecked={isClosed}
            onChange={(event) => onClosedChange(event.currentTarget.checked)}
            className="h-4 w-4"
          />
          Kapalı
        </label>

        <TimeInput
          name={`${day}.open`}
          label="Açılış"
          defaultValue={value?.open ?? ""}
          disabled={isClosed}
        />
        <TimeInput
          name={`${day}.close`}
          label="Kapanış"
          defaultValue={value?.close ?? ""}
          disabled={isClosed}
        />
        <TimeInput
          name={`${day}.breakStart`}
          label="Öğle arası başlangıç"
          defaultValue={value?.breakStart ?? ""}
          disabled={isClosed}
        />
        <TimeInput
          name={`${day}.breakEnd`}
          label="Öğle arası bitiş"
          defaultValue={value?.breakEnd ?? ""}
          disabled={isClosed}
        />
      </div>

      {errors ? <p className="mt-2 text-sm text-red-700">{errors.join(" ")}</p> : null}
    </fieldset>
  );
}

function TimeInput({
  name,
  label,
  defaultValue,
  disabled,
}: {
  name: string;
  label: string;
  defaultValue: string;
  disabled: boolean;
}) {
  return (
    <label className="text-xs text-foreground-muted">
      <span className="block">{label}</span>
      <input
        type="time"
        name={name}
        defaultValue={defaultValue}
        disabled={disabled}
        className={`${inputClassName} mt-1 w-32`}
      />
    </label>
  );
}
