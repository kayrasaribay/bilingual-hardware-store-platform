"use client";

import { useRef, useState, useTransition } from "react";

import { uploadMediaAction } from "@/app/admin/(panel)/settings/actions";
import { inputClassName } from "@/components/admin/field";
import type { ProductImageInput } from "@/server/products/schemas";
import { MAX_PRODUCT_IMAGES } from "@/server/products/schemas";

/**
 * Ürün görselleri (şartname 11.3, 23.4, 23.5).
 *
 * İlk sıradaki görsel ana görseldir. Sıra yukarı/aşağı düğmeleriyle ve
 * sürükle-bırak ile değiştirilebilir. Alternatif metin boş bırakılırsa
 * sunucu ürün adından üretir.
 *
 * Dosya doğrulaması sunucuda tekrarlanır; burada yalnızca kabul edilen
 * türler önerilir.
 */
type ProductImagesFieldProps = {
  initialImages: ProductImageInput[];
  errors?: string[];
};

export function ProductImagesField({ initialImages, errors }: ProductImagesFieldProps) {
  const [images, setImages] = useState(initialImages);
  const [message, setMessage] = useState<{ tone: "error" | "success"; text: string } | null>(null);
  const [isPending, startTransition] = useTransition();
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  function handleUpload() {
    const files = Array.from(fileInputRef.current?.files ?? []);

    if (files.length === 0) {
      setMessage({ tone: "error", text: "Önce en az bir dosya seçin." });
      return;
    }

    if (images.length + files.length > MAX_PRODUCT_IMAGES) {
      setMessage({
        tone: "error",
        text: `Bir ürüne en fazla ${MAX_PRODUCT_IMAGES} görsel eklenebilir.`,
      });
      return;
    }

    startTransition(async () => {
      const added: ProductImageInput[] = [];
      const problems: string[] = [];

      for (const file of files) {
        const formData = new FormData();
        formData.append("file", file);

        const result = await uploadMediaAction({ status: "idle" }, formData);

        if (result.status === "success" && result.mediaId) {
          added.push({ mediaAssetId: result.mediaId, altTextTr: "", altTextEn: "" });
        } else {
          problems.push(`${file.name}: ${result.message ?? "yüklenemedi"}`);
        }
      }

      // Başarılı yüklemeler korunur, başarısızlar ayrıca bildirilir; böylece
      // yarım kalan bir yükleme tüm işlemi kaybettirmez.
      if (added.length > 0) {
        setImages((current) => [...current, ...added]);
      }

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      setMessage(
        problems.length > 0
          ? { tone: "error", text: problems.join(" · ") }
          : { tone: "success", text: `${added.length} görsel eklendi.` },
      );
    });
  }

  function moveTo(from: number, to: number) {
    if (to < 0 || to >= images.length) {
      return;
    }

    setImages((current) => {
      const next = [...current];
      const [item] = next.splice(from, 1);

      if (item !== undefined) {
        next.splice(to, 0, item);
      }

      return next;
    });
  }

  function updateAlt(index: number, field: "altTextTr" | "altTextEn", value: string) {
    setImages((current) =>
      current.map((image, position) => (position === index ? { ...image, [field]: value } : image)),
    );
  }

  return (
    <div className="space-y-3">
      {/* Sunucu eylemi görselleri tek alandan okur. */}
      <input type="hidden" name="images" value={JSON.stringify(images)} />

      <div className="flex flex-wrap items-center gap-3">
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp"
          aria-label="Ürün görseli seç"
          className="max-w-full text-sm"
        />
        <button
          type="button"
          onClick={handleUpload}
          disabled={isPending}
          className="rounded border border-border px-3 py-2 text-sm disabled:opacity-60"
        >
          {isPending ? "Yükleniyor…" : "Görselleri yükle"}
        </button>
        <span className="text-xs text-foreground-muted">
          {images.length} / {MAX_PRODUCT_IMAGES} · JPG, PNG veya WEBP · en fazla 5 MB
        </span>
      </div>

      {message ? (
        <p
          role={message.tone === "error" ? "alert" : "status"}
          className={`text-sm ${message.tone === "error" ? "text-red-700" : "text-emerald-700"}`}
        >
          {message.text}
        </p>
      ) : null}

      {errors?.length ? <p className="text-sm text-red-700">{errors.join(" ")}</p> : null}

      {images.length === 0 ? (
        <p className="rounded border border-dashed border-border p-4 text-sm text-foreground-muted">
          Henüz görsel eklenmedi. Görsel eklenmezse sitede varsayılan ürün görseli kullanılır.
        </p>
      ) : (
        <ul aria-label="Ürün görselleri" className="space-y-2">
          {images.map((image, index) => (
            <li
              key={image.mediaAssetId}
              draggable
              onDragStart={() => setDragIndex(index)}
              onDragEnd={() => setDragIndex(null)}
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => {
                event.preventDefault();

                if (dragIndex !== null && dragIndex !== index) {
                  moveTo(dragIndex, index);
                }

                setDragIndex(null);
              }}
              className="flex flex-wrap items-start gap-3 rounded border border-border p-3"
            >
              {/* Görseller kimliğe göre sunulur; depolama anahtarı dışarı verilmez. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`/api/media/${image.mediaAssetId}`}
                alt=""
                className="h-16 w-16 rounded border border-border object-contain"
              />

              <div className="min-w-0 flex-1 space-y-2">
                <p className="text-xs font-medium">
                  {index === 0 ? "Ana görsel" : `${index + 1}. görsel`}
                </p>
                <input
                  type="text"
                  value={image.altTextTr}
                  onChange={(event) => updateAlt(index, "altTextTr", event.target.value)}
                  placeholder="Türkçe alternatif metin (boş bırakılırsa ürün adı kullanılır)"
                  aria-label={`${index + 1}. görsel Türkçe alternatif metin`}
                  className={inputClassName}
                />
                <input
                  type="text"
                  value={image.altTextEn}
                  onChange={(event) => updateAlt(index, "altTextEn", event.target.value)}
                  placeholder="İngilizce alternatif metin"
                  aria-label={`${index + 1}. görsel İngilizce alternatif metin`}
                  className={inputClassName}
                />
              </div>

              <div className="flex gap-1">
                <button
                  type="button"
                  onClick={() => moveTo(index, index - 1)}
                  disabled={index === 0}
                  aria-label={`${index + 1}. görseli yukarı taşı`}
                  className="rounded border border-border px-2 py-1 text-sm disabled:opacity-40"
                >
                  ↑
                </button>
                <button
                  type="button"
                  onClick={() => moveTo(index, index + 1)}
                  disabled={index === images.length - 1}
                  aria-label={`${index + 1}. görseli aşağı taşı`}
                  className="rounded border border-border px-2 py-1 text-sm disabled:opacity-40"
                >
                  ↓
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setImages((current) => current.filter((_, position) => position !== index))
                  }
                  aria-label={`${index + 1}. görseli kaldır`}
                  className="rounded border border-red-300 px-2 py-1 text-sm text-red-700"
                >
                  Kaldır
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
