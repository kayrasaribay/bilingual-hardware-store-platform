import Link from "next/link";

import { SelectField, TextField } from "@/components/admin/field";
import {
  INQUIRY_SORTS,
  INQUIRY_SORT_LABELS,
  INQUIRY_STATUSES,
  INQUIRY_STATUS_LABELS,
  INQUIRY_TYPES,
  INQUIRY_TYPE_LABELS,
} from "@/server/inquiries/constants";
import type { InquiryFilters } from "@/server/inquiries/service";

/**
 * Talep filtreleri (şartname 17.4, 18.3).
 *
 * Şartname form türü, durum, tarih aralığı, ad veya firma, telefon ve e-posta
 * filtrelerini ister. Filtreler GET formuyla adres satırına yazılır; böylece
 * sayfa yenilendiğinde veya bağlantı paylaşıldığında korunur. Filtreleme
 * veritabanında yapılır.
 *
 * 21st.dev'deki "Table with Filters" bileşeni TanStack Table ve shadcn/ui
 * gerektirdiği için kurulmadı; arama + durum filtresi deseni projenin kendi
 * alan bileşenlerine uyarlandı.
 */
type InquiryFiltersBarProps = {
  filters: InquiryFilters;
};

export function InquiryFiltersBar({ filters }: InquiryFiltersBarProps) {
  return (
    <form
      method="get"
      aria-label="Talep filtreleri"
      className="space-y-3 rounded-card border border-border bg-surface p-4"
    >
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <TextField
          name="arama"
          label="Ad veya firma"
          hint="Takip numarasıyla da arayabilirsiniz."
          defaultValue={filters.search}
        />
        <TextField name="telefon" label="Telefon" defaultValue={filters.phone} />
        <TextField name="eposta" label="E-posta" defaultValue={filters.email} />

        <SelectField
          name="tur"
          label="Form türü"
          defaultValue={filters.type ?? ""}
          options={[
            { value: "", label: "Tüm türler" },
            ...INQUIRY_TYPES.map((value) => ({ value, label: INQUIRY_TYPE_LABELS[value] })),
          ]}
        />
        <SelectField
          name="durum"
          label="Durum"
          defaultValue={filters.status ?? ""}
          options={[
            { value: "", label: "Tüm durumlar" },
            ...INQUIRY_STATUSES.map((value) => ({ value, label: INQUIRY_STATUS_LABELS[value] })),
          ]}
        />
        <SelectField
          name="sirala"
          label="Sıralama"
          defaultValue={filters.sort}
          options={INQUIRY_SORTS.map((value) => ({ value, label: INQUIRY_SORT_LABELS[value] }))}
        />

        <TextField
          name="baslangic"
          label="Başlangıç tarihi"
          type="date"
          defaultValue={filters.dateFrom}
        />
        <TextField name="bitis" label="Bitiş tarihi" type="date" defaultValue={filters.dateTo} />

        <SelectField
          name="arsiv"
          label="Arşiv"
          defaultValue={filters.includeArchived ? "1" : ""}
          options={[
            { value: "", label: "Arşivlenmemiş talepler" },
            { value: "1", label: "Arşivdekiler dahil" },
          ]}
        />
      </div>

      <div className="flex flex-wrap gap-3">
        <button
          type="submit"
          className="rounded bg-accent px-4 py-2 text-sm text-accent-foreground"
        >
          Filtrele
        </button>
        <Link href="/admin/requests" className="rounded border border-border px-3 py-2 text-sm">
          Filtreleri temizle
        </Link>
      </div>
    </form>
  );
}
