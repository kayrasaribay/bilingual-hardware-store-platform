"use client";

import { useState } from "react";

import { inputClassName } from "@/components/admin/field";
import type { ProductInput } from "@/server/products/schemas";
import { MAX_PRODUCT_SPECIFICATIONS } from "@/server/products/schemas";

/**
 * Teknik özellik satırları (şartname 11.7).
 *
 * Her özellik için Türkçe ve İngilizce etiket ile değer girilir. Satır sırası
 * kaydedilir; tamamen boş satırlar sunucuda atılır.
 */
type SpecificationRow = ProductInput["specifications"][number];

const EMPTY_ROW: SpecificationRow = { labelTr: "", labelEn: "", valueTr: "", valueEn: "" };

type ProductSpecificationsFieldProps = {
  initialSpecifications: SpecificationRow[];
  fieldErrors?: Record<string, string[]>;
};

export function ProductSpecificationsField({
  initialSpecifications,
  fieldErrors,
}: ProductSpecificationsFieldProps) {
  const [rows, setRows] = useState(
    initialSpecifications.length > 0 ? initialSpecifications : [EMPTY_ROW],
  );

  function update(index: number, field: keyof SpecificationRow, value: string) {
    setRows((current) =>
      current.map((row, position) => (position === index ? { ...row, [field]: value } : row)),
    );
  }

  function moveTo(from: number, to: number) {
    if (to < 0 || to >= rows.length) {
      return;
    }

    setRows((current) => {
      const next = [...current];
      const [item] = next.splice(from, 1);

      if (item !== undefined) {
        next.splice(to, 0, item);
      }

      return next;
    });
  }

  return (
    <div className="space-y-3">
      {/* Sunucu eylemi satırları tek alandan okur. */}
      <input type="hidden" name="specifications" value={JSON.stringify(rows)} />

      <ul aria-label="Teknik özellikler" className="space-y-3">
        {rows.map((row, index) => {
          const labelError = fieldErrors?.[`specifications.${index}.labelTr`];

          return (
            <li key={index} className="rounded border border-border p-3">
              <div className="grid gap-2 md:grid-cols-2">
                <input
                  type="text"
                  value={row.labelTr}
                  onChange={(event) => update(index, "labelTr", event.target.value)}
                  placeholder="Özellik (Türkçe), örn. Çap"
                  aria-label={`${index + 1}. özellik Türkçe adı`}
                  aria-invalid={labelError ? true : undefined}
                  className={inputClassName}
                />
                <input
                  type="text"
                  value={row.labelEn}
                  onChange={(event) => update(index, "labelEn", event.target.value)}
                  placeholder="Özellik (İngilizce), örn. Diameter"
                  aria-label={`${index + 1}. özellik İngilizce adı`}
                  className={inputClassName}
                />
                <input
                  type="text"
                  value={row.valueTr}
                  onChange={(event) => update(index, "valueTr", event.target.value)}
                  placeholder="Değer (Türkçe), örn. 50 mm"
                  aria-label={`${index + 1}. özellik Türkçe değeri`}
                  className={inputClassName}
                />
                <input
                  type="text"
                  value={row.valueEn}
                  onChange={(event) => update(index, "valueEn", event.target.value)}
                  placeholder="Değer (İngilizce), örn. 50 mm"
                  aria-label={`${index + 1}. özellik İngilizce değeri`}
                  className={inputClassName}
                />
              </div>

              {labelError ? (
                <p className="mt-2 text-sm text-red-700">{labelError.join(" ")}</p>
              ) : null}

              <div className="mt-2 flex flex-wrap gap-1">
                <button
                  type="button"
                  onClick={() => moveTo(index, index - 1)}
                  disabled={index === 0}
                  aria-label={`${index + 1}. özelliği yukarı taşı`}
                  className="rounded border border-border px-2 py-1 text-sm disabled:opacity-40"
                >
                  ↑
                </button>
                <button
                  type="button"
                  onClick={() => moveTo(index, index + 1)}
                  disabled={index === rows.length - 1}
                  aria-label={`${index + 1}. özelliği aşağı taşı`}
                  className="rounded border border-border px-2 py-1 text-sm disabled:opacity-40"
                >
                  ↓
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setRows((current) =>
                      current.length === 1
                        ? [EMPTY_ROW]
                        : current.filter((_, position) => position !== index),
                    )
                  }
                  aria-label={`${index + 1}. özelliği sil`}
                  className="rounded border border-red-300 px-2 py-1 text-sm text-red-700"
                >
                  Sil
                </button>
              </div>
            </li>
          );
        })}
      </ul>

      <button
        type="button"
        onClick={() => setRows((current) => [...current, EMPTY_ROW])}
        disabled={rows.length >= MAX_PRODUCT_SPECIFICATIONS}
        className="rounded border border-border px-3 py-2 text-sm disabled:opacity-60"
      >
        Özellik ekle
      </button>
    </div>
  );
}
