"use client";

import { useRef, useState, useTransition } from "react";

import { saveStorePhotosAction, uploadMediaAction } from "@/app/admin/(panel)/settings/actions";
import { inputClassName } from "@/components/admin/field";
import { FormSection } from "@/components/admin/form-section";
import { MAX_STORE_PHOTOS } from "@/server/homepage/schemas";
import type { StorePhotoRow } from "@/server/homepage/service";

/**
 * Mağaza fotoğrafları galerisi (şartname 9.6).
 *
 * Çoklu yükleme, sıralama, alternatif metin ve pasife alma desteklenir.
 * Dosya türü ve boyut denetimi sunucudaki medya servisinde tekrarlanır.
 */
type StorePhotosFormProps = {
  photos: StorePhotoRow[];
};

export function StorePhotosForm({ photos }: StorePhotosFormProps) {
  const [rows, setRows] = useState<StorePhotoRow[]>(photos);
  const [message, setMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const fileInputRef = useRef<HTMLInputElement>(null);

  function upload() {
    const files = Array.from(fileInputRef.current?.files ?? []);

    if (files.length === 0) {
      setMessage("Önce en az bir dosya seçin.");
      return;
    }

    if (rows.length + files.length > MAX_STORE_PHOTOS) {
      setMessage(`En fazla ${MAX_STORE_PHOTOS} fotoğraf eklenebilir.`);
      return;
    }

    startTransition(async () => {
      const added: StorePhotoRow[] = [];
      const problems: string[] = [];

      for (const file of files) {
        const formData = new FormData();
        formData.append("file", file);

        const result = await uploadMediaAction({ status: "idle" }, formData);

        if (result.status === "success" && result.mediaId) {
          added.push({
            id: "",
            mediaAssetId: result.mediaId,
            altTextTr: "",
            altTextEn: "",
            isActive: true,
          });
        } else {
          problems.push(`${file.name}: ${result.message ?? "yüklenemedi"}`);
        }
      }

      if (added.length > 0) {
        setRows((current) => [...current, ...added]);
      }

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      setMessage(problems.length > 0 ? problems.join(" · ") : `${added.length} fotoğraf eklendi.`);
    });
  }

  function update(index: number, patch: Partial<StorePhotoRow>) {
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

  return (
    <FormSection
      title="Mağaza Fotoğrafları"
      description="Ana sayfada gösterilen mağaza, raf, depo veya ekip fotoğrafları. Sıra buradaki sıradır."
      action={saveStorePhotosAction}
    >
      {(fieldErrors) => (
        <>
          <input type="hidden" name="photos" value={JSON.stringify(rows)} />

          <div className="flex flex-wrap items-center gap-3">
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp"
              aria-label="Mağaza fotoğrafı seç"
              className="max-w-full text-sm"
            />
            <button
              type="button"
              onClick={upload}
              disabled={isPending}
              className="rounded border border-border px-3 py-2 text-sm disabled:opacity-60"
            >
              {isPending ? "Yükleniyor…" : "Fotoğrafları yükle"}
            </button>
            <span className="text-xs text-foreground-muted">
              {rows.length} / {MAX_STORE_PHOTOS} · JPG, PNG veya WEBP · en fazla 5 MB
            </span>
          </div>

          {message ? (
            <p role="status" className="text-sm text-foreground-muted">
              {message}
            </p>
          ) : null}

          {fieldErrors?.photos ? (
            <p className="text-sm text-red-700">{fieldErrors.photos.join(" ")}</p>
          ) : null}

          {rows.length === 0 ? (
            <p className="rounded border border-dashed border-border p-4 text-sm text-foreground-muted">
              Henüz fotoğraf eklenmemiş. Fotoğraf yoksa bu bölüm sitede görünmez.
            </p>
          ) : (
            <ul aria-label="Mağaza fotoğrafları" className="space-y-2">
              {rows.map((row, index) => (
                <li
                  key={row.mediaAssetId}
                  className="flex flex-wrap items-start gap-3 rounded border border-border p-3"
                >
                  {/* Görseller kimliğe göre sunulur; depolama anahtarı dışarı verilmez. */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={`/api/media/${row.mediaAssetId}`}
                    alt=""
                    className="h-16 w-16 rounded border border-border object-cover"
                  />

                  <div className="min-w-0 flex-1 space-y-2">
                    <input
                      type="text"
                      value={row.altTextTr}
                      onChange={(event) => update(index, { altTextTr: event.target.value })}
                      placeholder="Alternatif metin (Türkçe)"
                      aria-label={`${index + 1}. fotoğraf Türkçe alternatif metin`}
                      className={inputClassName}
                    />
                    <input
                      type="text"
                      value={row.altTextEn}
                      onChange={(event) => update(index, { altTextEn: event.target.value })}
                      placeholder="Alternatif metin (İngilizce)"
                      aria-label={`${index + 1}. fotoğraf İngilizce alternatif metin`}
                      className={inputClassName}
                    />
                    <label className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={row.isActive}
                        onChange={(event) => update(index, { isActive: event.target.checked })}
                        className="size-4 accent-accent"
                      />
                      Aktif
                    </label>
                  </div>

                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => move(index, index - 1)}
                      disabled={index === 0}
                      aria-label={`${index + 1}. fotoğrafı yukarı taşı`}
                      className="rounded border border-border px-2 py-1 text-sm disabled:opacity-40"
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      onClick={() => move(index, index + 1)}
                      disabled={index === rows.length - 1}
                      aria-label={`${index + 1}. fotoğrafı aşağı taşı`}
                      className="rounded border border-border px-2 py-1 text-sm disabled:opacity-40"
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setRows((current) => current.filter((_, position) => position !== index))
                      }
                      aria-label={`${index + 1}. fotoğrafı sil`}
                      className="rounded border border-red-300 px-2 py-1 text-sm text-red-700"
                    >
                      Sil
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </FormSection>
  );
}
