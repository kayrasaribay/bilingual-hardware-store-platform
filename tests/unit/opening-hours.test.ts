import { describe, expect, it } from "vitest";

import {
  createDefaultOpeningHours,
  openingHoursSchema,
  parseOpeningHours,
  WEEK_DAYS,
} from "@/server/settings/opening-hours";

/** Testlerde tekrar eden gün nesnesini kısaltmak için yardımcı. */
function withMonday(monday: Record<string, unknown>) {
  return { ...createDefaultOpeningHours(), monday };
}

describe("çalışma saatleri doğrulaması", () => {
  it("yedi günün tamamı için varsayılan üretir ve hepsi kapalıdır", () => {
    const defaults = createDefaultOpeningHours();

    expect(Object.keys(defaults)).toHaveLength(WEEK_DAYS.length);
    expect(WEEK_DAYS.every((day) => defaults[day]?.isClosed)).toBe(true);
  });

  it("geçerli bir programı kabul eder", () => {
    const result = openingHoursSchema.safeParse(
      withMonday({
        isClosed: false,
        open: "08:30",
        close: "19:00",
        breakStart: null,
        breakEnd: null,
      }),
    );

    expect(result.success).toBe(true);
  });

  it("öğle arası ile birlikte geçerli programı kabul eder", () => {
    const result = openingHoursSchema.safeParse(
      withMonday({
        isClosed: false,
        open: "08:30",
        close: "19:00",
        breakStart: "12:30",
        breakEnd: "13:30",
      }),
    );

    expect(result.success).toBe(true);
  });

  it("açık günde açılış saati yoksa reddeder", () => {
    const result = openingHoursSchema.safeParse(
      withMonday({ isClosed: false, open: null, close: null, breakStart: null, breakEnd: null }),
    );

    expect(result.success).toBe(false);
  });

  it("kapanış saati açılıştan önceyse reddeder", () => {
    const result = openingHoursSchema.safeParse(
      withMonday({
        isClosed: false,
        open: "19:00",
        close: "08:30",
        breakStart: null,
        breakEnd: null,
      }),
    );

    expect(result.success).toBe(false);
  });

  it("geçersiz saat biçimini reddeder", () => {
    const result = openingHoursSchema.safeParse(
      withMonday({
        isClosed: false,
        open: "8:30",
        close: "19:00",
        breakStart: null,
        breakEnd: null,
      }),
    );

    expect(result.success).toBe(false);
  });

  it("24:00 gibi geçersiz saati reddeder", () => {
    const result = openingHoursSchema.safeParse(
      withMonday({
        isClosed: false,
        open: "24:00",
        close: "25:00",
        breakStart: null,
        breakEnd: null,
      }),
    );

    expect(result.success).toBe(false);
  });

  it("öğle arasının yalnızca bir ucu girilmişse reddeder", () => {
    const result = openingHoursSchema.safeParse(
      withMonday({
        isClosed: false,
        open: "08:30",
        close: "19:00",
        breakStart: "12:30",
        breakEnd: null,
      }),
    );

    expect(result.success).toBe(false);
  });

  it("eksik gün varsa reddeder", () => {
    const incomplete = { ...createDefaultOpeningHours() };
    delete (incomplete as Record<string, unknown>).sunday;

    expect(openingHoursSchema.safeParse(incomplete).success).toBe(false);
  });

  it("bozuk veriyi varsayılan programa düşürür", () => {
    const parsed = parseOpeningHours({ tamamen: "bozuk" });

    expect(Object.keys(parsed)).toHaveLength(WEEK_DAYS.length);
    expect(parsed.monday?.isClosed).toBe(true);
  });

  it("geçerli veriyi olduğu gibi geri verir", () => {
    const valid = withMonday({
      isClosed: false,
      open: "09:00",
      close: "18:00",
      breakStart: null,
      breakEnd: null,
    });

    expect(parseOpeningHours(valid).monday?.open).toBe("09:00");
  });
});
