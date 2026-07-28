import { INQUIRY_SORTS, INQUIRY_STATUSES, INQUIRY_TYPES, type InquirySort } from "./constants";
import type { InquiryFilters } from "./service";

/**
 * Adres satırındaki filtre değerlerinin okunması (şartname 17.4).
 *
 * Liste sayfası ve CSV dışa aktarma aynı filtreleri kullanır; ayrışmaması için
 * çözümleme tek yerdedir. Bilinmeyen değerler yok sayılır.
 */
export type SearchParams = Record<string, string | string[] | undefined>;

/** Filtre anahtarları; sayfalama ve dışa aktarma bağlantıları da bunu kullanır. */
export const INQUIRY_FILTER_KEYS = [
  "arama",
  "telefon",
  "eposta",
  "tur",
  "durum",
  "sirala",
  "baslangic",
  "bitis",
  "arsiv",
] as const;

export function singleParam(params: SearchParams, key: string): string {
  const value = params[key];

  return typeof value === "string" ? value.trim() : "";
}

function oneOf<T extends string>(value: string, allowed: readonly T[]): T | null {
  return (allowed as readonly string[]).includes(value) ? (value as T) : null;
}

export function readInquiryFilters(params: SearchParams): InquiryFilters {
  const page = Number.parseInt(singleParam(params, "sayfa"), 10);

  return {
    type: oneOf(singleParam(params, "tur"), INQUIRY_TYPES),
    status: oneOf(singleParam(params, "durum"), INQUIRY_STATUSES),
    search: singleParam(params, "arama"),
    phone: singleParam(params, "telefon"),
    email: singleParam(params, "eposta"),
    dateFrom: singleParam(params, "baslangic"),
    dateTo: singleParam(params, "bitis"),
    includeArchived: singleParam(params, "arsiv") === "1",
    sort: oneOf<InquirySort>(singleParam(params, "sirala"), INQUIRY_SORTS) ?? "yeni",
    page: Number.isFinite(page) && page > 0 ? page : 1,
  };
}

/** Mevcut filtreleri koruyan sorgu dizesi. */
export function buildInquiryQuery(params: SearchParams): URLSearchParams {
  const query = new URLSearchParams();

  for (const key of INQUIRY_FILTER_KEYS) {
    const value = singleParam(params, key);

    if (value !== "") {
      query.set(key, value);
    }
  }

  return query;
}
