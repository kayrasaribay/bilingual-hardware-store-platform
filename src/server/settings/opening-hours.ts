import { z } from "zod";

/**
 * Haftalık çalışma programı (şartname 15.3).
 * Veritabanında JSON olarak saklanır; okuma ve yazma sırasında bu şema ile
 * doğrulanır, böylece bozuk kayıtlar arayüze taşınmaz.
 */

export const WEEK_DAYS = [
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
] as const;

export type WeekDay = (typeof WEEK_DAYS)[number];

/** Yönetim panelinde gösterilecek gün adları. */
export const WEEK_DAY_LABELS: Record<WeekDay, string> = {
  monday: "Pazartesi",
  tuesday: "Salı",
  wednesday: "Çarşamba",
  thursday: "Perşembe",
  friday: "Cuma",
  saturday: "Cumartesi",
  sunday: "Pazar",
};

const timeSchema = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Saat 08:30 biçiminde girilmelidir.");

const dayHoursSchema = z
  .object({
    isClosed: z.boolean(),
    open: timeSchema.nullable(),
    close: timeSchema.nullable(),
    // Öğle arası isteğe bağlıdır.
    breakStart: timeSchema.nullable().default(null),
    breakEnd: timeSchema.nullable().default(null),
  })
  .refine((day) => day.isClosed || (day.open !== null && day.close !== null), {
    message: "Açık günlerde açılış ve kapanış saati girilmelidir.",
  })
  .refine(
    (day) => day.isClosed || day.open === null || day.close === null || day.open < day.close,
    {
      message: "Kapanış saati açılış saatinden sonra olmalıdır.",
    },
  )
  .refine(
    (day) => (day.breakStart === null) === (day.breakEnd === null),
    "Öğle arası için başlangıç ve bitiş saatinin ikisi de girilmelidir.",
  );

export const openingHoursSchema = z.record(z.enum(WEEK_DAYS), dayHoursSchema);

export type OpeningHours = z.infer<typeof openingHoursSchema>;

const CLOSED_DAY = { isClosed: true, open: null, close: null, breakStart: null, breakEnd: null };

/** Hiç ayar girilmediğinde kullanılan varsayılan: tüm günler kapalı. */
export function createDefaultOpeningHours(): OpeningHours {
  return Object.fromEntries(WEEK_DAYS.map((day) => [day, { ...CLOSED_DAY }])) as OpeningHours;
}

/**
 * Veritabanındaki JSON değerini güvenle okur.
 * Değer bozuk veya eksikse varsayılan program döner.
 */
export function parseOpeningHours(value: unknown): OpeningHours {
  const result = openingHoursSchema.safeParse(value);

  return result.success ? result.data : createDefaultOpeningHours();
}
