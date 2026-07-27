"use client";

import { useRef, useState, useTransition } from "react";

import { uploadMediaAction, type MediaUploadState } from "@/app/admin/(panel)/settings/actions";

/**
 * Tek görsel seçme ve yükleme alanı.
 *
 * Yükleme, ayar formunun içinde ayrı bir form açmadan sunucu eylemi doğrudan
 * çağrılarak yapılır. Seçilen görselin kimliği gizli alanda taşınır; asıl
 * kayıt, bölümün "Kaydet" düğmesiyle gerçekleşir.
 *
 * Dosya türü ve boyut denetimi sunucuda tekrarlanır (şartname 27.1).
 */
type MediaPickerProps = {
  name: string;
  label: string;
  hint?: string;
  initialMediaId: string | null;
};

export function MediaPicker({ name, label, hint, initialMediaId }: MediaPickerProps) {
  const [mediaId, setMediaId] = useState(initialMediaId);
  const [state, setState] = useState<MediaUploadState>({ status: "idle" });
  const [isPending, startTransition] = useTransition();
  const fileInputRef = useRef<HTMLInputElement>(null);

  function handleUpload() {
    const file = fileInputRef.current?.files?.[0];

    if (!file) {
      setState({ status: "error", message: "Önce bir dosya seçin." });
      return;
    }

    const formData = new FormData();
    formData.append("file", file);

    startTransition(async () => {
      const result = await uploadMediaAction({ status: "idle" }, formData);
      setState(result);

      if (result.status === "success" && result.mediaId) {
        setMediaId(result.mediaId);
      }
    });
  }

  return (
    <div className="space-y-2">
      <p className="text-sm font-medium">{label}</p>
      {hint ? <p className="text-xs text-foreground-muted">{hint}</p> : null}

      {/* Seçili görselin kimliği ayar formuyla birlikte gönderilir. */}
      <input type="hidden" name={name} value={mediaId ?? ""} />

      <div className="flex flex-wrap items-center gap-3">
        {mediaId ? (
          // Görseller kimliğe göre sunulur; depolama anahtarı dışarı verilmez.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={`/api/media/${mediaId}`}
            alt={`${label} önizlemesi`}
            className="h-16 w-16 rounded border border-border object-contain"
          />
        ) : (
          <span className="text-sm text-foreground-muted">Görsel seçilmedi</span>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/x-icon"
          aria-label={`${label} dosyası seç`}
          className="max-w-full text-sm"
        />

        <button
          type="button"
          onClick={handleUpload}
          disabled={isPending}
          className="rounded border border-border px-3 py-2 text-sm disabled:opacity-60"
        >
          {isPending ? "Yükleniyor…" : "Yükle"}
        </button>

        {mediaId ? (
          <button
            type="button"
            onClick={() => {
              setMediaId(null);
              setState({ status: "idle" });
            }}
            className="rounded border border-border px-3 py-2 text-sm"
          >
            Kaldır
          </button>
        ) : null}
      </div>

      {state.message ? (
        <p
          role={state.status === "error" ? "alert" : "status"}
          className={`text-sm ${state.status === "error" ? "text-red-700" : "text-emerald-700"}`}
        >
          {state.message}
        </p>
      ) : null}
    </div>
  );
}
