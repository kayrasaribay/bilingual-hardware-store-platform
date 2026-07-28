"use client";

import { useRef, useState, useTransition } from "react";

import {
  saveHomepageFeaturesAction,
  uploadMediaAction,
} from "@/app/admin/(panel)/settings/actions";
import { inputClassName } from "@/components/admin/field";
import { FormSection } from "@/components/admin/form-section";
import { MAX_HOMEPAGE_FEATURES } from "@/server/homepage/schemas";
import type { HomepageFeatureRow } from "@/server/homepage/service";

/**
 * "Neden bizi tercih etmelisiniz" maddeleri (şartname 9.1).
 *
 * Dinamik listedir: madde eklenir, silinir, sıralanır ve pasife alınabilir.
 * Başlık iki dilde zorunludur; içerik halka açık sitede iki dilde görünür.
 */
type HomepageFeaturesFormProps = {
  features: HomepageFeatureRow[];
};

const EMPTY: HomepageFeatureRow = {
  id: "",
  titleTr: "",
  titleEn: "",
  descriptionTr: "",
  descriptionEn: "",
  iconMediaId: null,
  isActive: true,
};

export function HomepageFeaturesForm({ features }: HomepageFeaturesFormProps) {
  const [rows, setRows] = useState<HomepageFeatureRow[]>(features);
  const [uploadingIndex, setUploadingIndex] = useState<number | null>(null);
  const [isPending, startTransition] = useTransition();
  const fileInputs = useRef<Record<number, HTMLInputElement | null>>({});

  function update(index: number, patch: Partial<HomepageFeatureRow>) {
    setRows((current) =>
      current.map((row, position) => (position === index ? { ...row, ...patch } : row)),
    );
  }

  function move(from: number, to: number) {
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

  function uploadIcon(index: number) {
    const file = fileInputs.current[index]?.files?.[0];

    if (!file) {
      return;
    }

    const formData = new FormData();
    formData.append("file", file);
    setUploadingIndex(index);

    startTransition(async () => {
      const result = await uploadMediaAction({ status: "idle" }, formData);

      if (result.status === "success" && result.mediaId) {
        update(index, { iconMediaId: result.mediaId });
      }

      setUploadingIndex(null);
    });
  }

  return (
    <FormSection
      title="Neden Bizi Tercih Etmelisiniz"
      description="Ana sayfada gösterilen maddeler. Sıra buradaki sıradır; pasif maddeler sitede görünmez."
      action={saveHomepageFeaturesAction}
    >
      {(fieldErrors) => (
        <>
          <input type="hidden" name="features" value={JSON.stringify(rows)} />

          {rows.length === 0 ? (
            <p className="rounded border border-dashed border-border p-4 text-sm text-foreground-muted">
              Henüz madde eklenmemiş.
            </p>
          ) : null}

          <ul aria-label="Neden bizi tercih etmelisiniz maddeleri" className="space-y-3">
            {rows.map((row, index) => (
              <li key={row.id || `yeni-${index}`} className="rounded border border-border p-3">
                <div className="grid gap-2 md:grid-cols-2">
                  <div>
                    <input
                      type="text"
                      value={row.titleTr}
                      onChange={(event) => update(index, { titleTr: event.target.value })}
                      placeholder="Başlık (Türkçe)"
                      aria-label={`${index + 1}. madde Türkçe başlık`}
                      className={inputClassName}
                    />
                    {fieldErrors?.[`features.${index}.titleTr`] ? (
                      <p className="mt-1 text-sm text-red-700">
                        {fieldErrors[`features.${index}.titleTr`]?.join(" ")}
                      </p>
                    ) : null}
                  </div>

                  <div>
                    <input
                      type="text"
                      value={row.titleEn}
                      onChange={(event) => update(index, { titleEn: event.target.value })}
                      placeholder="Başlık (İngilizce)"
                      aria-label={`${index + 1}. madde İngilizce başlık`}
                      className={inputClassName}
                    />
                    {fieldErrors?.[`features.${index}.titleEn`] ? (
                      <p className="mt-1 text-sm text-red-700">
                        {fieldErrors[`features.${index}.titleEn`]?.join(" ")}
                      </p>
                    ) : null}
                  </div>

                  <textarea
                    value={row.descriptionTr}
                    onChange={(event) => update(index, { descriptionTr: event.target.value })}
                    placeholder="Açıklama (Türkçe)"
                    aria-label={`${index + 1}. madde Türkçe açıklama`}
                    rows={2}
                    className={inputClassName}
                  />
                  <textarea
                    value={row.descriptionEn}
                    onChange={(event) => update(index, { descriptionEn: event.target.value })}
                    placeholder="Açıklama (İngilizce)"
                    aria-label={`${index + 1}. madde İngilizce açıklama`}
                    rows={2}
                    className={inputClassName}
                  />
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-3">
                  {row.iconMediaId ? (
                    // Görseller kimliğe göre sunulur; depolama anahtarı dışarı verilmez.
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={`/api/media/${row.iconMediaId}`}
                      alt=""
                      className="size-10 rounded border border-border object-contain"
                    />
                  ) : null}

                  <input
                    ref={(element) => {
                      fileInputs.current[index] = element;
                    }}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    aria-label={`${index + 1}. madde ikon dosyası`}
                    className="max-w-full text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => uploadIcon(index)}
                    disabled={isPending}
                    className="rounded border border-border px-3 py-1.5 text-sm disabled:opacity-60"
                  >
                    {uploadingIndex === index ? "Yükleniyor…" : "İkon yükle"}
                  </button>

                  {row.iconMediaId ? (
                    <button
                      type="button"
                      onClick={() => update(index, { iconMediaId: null })}
                      className="rounded border border-border px-3 py-1.5 text-sm"
                    >
                      İkonu kaldır
                    </button>
                  ) : null}

                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={row.isActive}
                      onChange={(event) => update(index, { isActive: event.target.checked })}
                      className="size-4 accent-accent"
                    />
                    Aktif
                  </label>

                  <span className="ml-auto flex gap-1">
                    <button
                      type="button"
                      onClick={() => move(index, index - 1)}
                      disabled={index === 0}
                      aria-label={`${index + 1}. maddeyi yukarı taşı`}
                      className="rounded border border-border px-2 py-1 text-sm disabled:opacity-40"
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      onClick={() => move(index, index + 1)}
                      disabled={index === rows.length - 1}
                      aria-label={`${index + 1}. maddeyi aşağı taşı`}
                      className="rounded border border-border px-2 py-1 text-sm disabled:opacity-40"
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setRows((current) => current.filter((_, position) => position !== index))
                      }
                      aria-label={`${index + 1}. maddeyi sil`}
                      className="rounded border border-red-300 px-2 py-1 text-sm text-red-700"
                    >
                      Sil
                    </button>
                  </span>
                </div>
              </li>
            ))}
          </ul>

          <button
            type="button"
            onClick={() => setRows((current) => [...current, { ...EMPTY }])}
            disabled={rows.length >= MAX_HOMEPAGE_FEATURES}
            className="rounded border border-border px-3 py-2 text-sm disabled:opacity-60"
          >
            Madde ekle
          </button>
        </>
      )}
    </FormSection>
  );
}
