"use client";

import { useActionState, useEffect, useRef } from "react";

import { initialFormState, type FormState } from "./form-section";

/**
 * Yıkıcı işlemler için açık onay (şartname 18.3, 41.3).
 *
 * 21st.dev kataloğundaki onay diyalogları Radix tabanlı olduğundan bunun
 * yerine tarayıcının kendi `<dialog>` öğesi kullanılmıştır: odak tuzağı, Esc
 * ile kapanma ve arka plan engelleme ek paket olmadan gelir.
 *
 * Bağlı kayıt varsa silme sunucuda da engellenir; burada yalnızca kullanıcıya
 * gerekçesi gösterilir.
 */
type ConfirmDialogProps = {
  triggerLabel: string;
  title: string;
  description: string;
  confirmLabel: string;
  /** Doluysa onay düğmesi gösterilmez ve nedeni açıklanır. */
  blockedReason?: string;
  /** Onaydan önce doldurulması gereken ek alanlar (hedef kategori seçimi gibi). */
  fields?: React.ReactNode;
  /** Yıkıcı olmayan onaylarda (çoğaltma gibi) nötr görünüm kullanılır. */
  tone?: "destructive" | "neutral";
  action: (state: FormState, formData: FormData) => Promise<FormState>;
};

export function ConfirmDialog({
  triggerLabel,
  title,
  description,
  confirmLabel,
  blockedReason,
  fields,
  tone = "destructive",
  action,
}: ConfirmDialogProps) {
  const isDestructive = tone === "destructive";
  const [state, formAction, isPending] = useActionState(action, initialFormState);
  const dialogRef = useRef<HTMLDialogElement>(null);

  // Sunucu bir kural hatası döndürdüğünde diyalog açık kalmalıdır ki
  // yönetici gerekçeyi görebilsin.
  useEffect(() => {
    if (state.status === "error") {
      dialogRef.current?.showModal();
    }
  }, [state]);

  return (
    <>
      <button
        type="button"
        onClick={() => dialogRef.current?.showModal()}
        className={`rounded border px-3 py-1.5 text-sm ${
          isDestructive ? "border-red-300 text-red-700" : "border-border"
        }`}
      >
        {triggerLabel}
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby="onay-basligi"
        className="m-auto w-[min(28rem,90vw)] rounded-card border border-border bg-surface p-5 text-foreground backdrop:bg-black/40"
      >
        <h2 id="onay-basligi" className="text-base font-semibold">
          {title}
        </h2>
        <p className="mt-2 text-sm text-foreground-muted">{description}</p>

        {blockedReason ? (
          <p className="mt-3 rounded border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
            {blockedReason}
          </p>
        ) : null}

        {state.status === "error" && state.message ? (
          <p
            role="alert"
            className="mt-3 rounded border border-red-300 bg-red-50 p-3 text-sm text-red-800"
          >
            {state.message}
          </p>
        ) : null}

        {blockedReason ? (
          <div className="mt-4 flex justify-end">
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              className="rounded border border-border px-3 py-2 text-sm"
            >
              Vazgeç
            </button>
          </div>
        ) : (
          <form action={formAction} className="mt-4 space-y-4">
            {fields ? <fieldset disabled={isPending}>{fields}</fieldset> : null}

            <div className="flex flex-wrap justify-end gap-3">
              <button
                type="button"
                onClick={() => dialogRef.current?.close()}
                className="rounded border border-border px-3 py-2 text-sm"
              >
                Vazgeç
              </button>
              <button
                type="submit"
                disabled={isPending}
                className={`rounded px-4 py-2 text-sm disabled:opacity-60 ${
                  isDestructive ? "bg-red-700 text-white" : "bg-accent text-accent-foreground"
                }`}
              >
                {isPending ? "İşleniyor…" : confirmLabel}
              </button>
            </div>
          </form>
        )}
      </dialog>
    </>
  );
}
