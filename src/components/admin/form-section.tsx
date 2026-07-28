"use client";

import { useActionState, useEffect, useRef, useState } from "react";

import { restoreFormValues } from "@/components/form-values";

export type FormState = {
  status: "idle" | "success" | "error";
  message?: string;
  fieldErrors?: Record<string, string[]>;
};

export const initialFormState: FormState = { status: "idle" };

type FormSectionProps = {
  title: string;
  description?: string;
  submitLabel?: string;
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  children: (fieldErrors: Record<string, string[]> | undefined) => React.ReactNode;
};

/**
 * Panel formlarının ortak kabuğu. Site ayarları grupları ve katalog
 * (kategori/marka) formları aynı davranışı paylaşır.
 *
 * Kaydet çubuğu 21st.dev "Save Changes Toast" bileşeninden uyarlanmıştır:
 * kaydedilmemiş değişiklik → kaydediliyor → kaydedildi durumları ve
 * "Geri al" eylemi aynıdır. Uyarlamada framer-motion ve ikon paketi yerine
 * sade CSS geçişi kullanılmıştır.
 *
 * İş mantığı burada değildir; doğrulama ve kayıt sunucu eyleminde yapılır.
 */
export function FormSection({
  title,
  description,
  submitLabel = "Kaydet",
  action,
  children,
}: FormSectionProps) {
  const [state, formAction, isPending] = useActionState(action, initialFormState);
  const [isDirty, setDirty] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const submitted = useRef<FormData | null>(null);

  // Doğrulama hatasında yöneticinin yazdığı değerler korunur; gerekçesi
  // `@/components/form-values` dosyasındadır.
  useEffect(() => {
    const form = formRef.current;
    const values = submitted.current;

    if (state.status !== "error" || form === null || values === null) {
      return;
    }

    restoreFormValues(form, values);
  }, [state]);

  // Başarılı kayıttan sonra form artık "değişmiş" sayılmaz.
  // Sunucu yanıtı değiştiğinde durum render sırasında düzeltilir; böylece
  // gereksiz ikinci bir render turu oluşmaz.
  const [lastState, setLastState] = useState(state);

  if (state !== lastState) {
    setLastState(state);

    if (state.status === "success") {
      setDirty(false);
    }
  }

  // Kaydedilmemiş değişiklik varken sayfadan ayrılmak uyarı üretir
  // (şartname 18.3).
  useEffect(() => {
    if (!isDirty) {
      return;
    }

    function handleBeforeUnload(event: BeforeUnloadEvent) {
      event.preventDefault();
    }

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isDirty]);

  return (
    <section
      aria-labelledby={`${title}-baslik`}
      className="rounded-card border border-border bg-surface p-4 md:p-5"
    >
      <h2 id={`${title}-baslik`} className="text-base font-semibold">
        {title}
      </h2>
      {description ? <p className="mt-1 text-sm text-foreground-muted">{description}</p> : null}

      <form
        ref={formRef}
        action={(formData) => {
          submitted.current = formData;
          formAction(formData);
        }}
        onChange={() => setDirty(true)}
        className="mt-4 space-y-4"
        noValidate
      >
        <fieldset disabled={isPending} className="space-y-4">
          {children(state.fieldErrors)}
        </fieldset>

        {state.status === "error" && state.message ? (
          <p
            role="alert"
            className="rounded border border-red-300 bg-red-50 p-3 text-sm text-red-800"
          >
            {state.message}
          </p>
        ) : null}

        <div className="flex flex-wrap items-center gap-3 border-t border-border pt-3">
          <button
            type="submit"
            disabled={isPending}
            className="rounded bg-accent px-4 py-2 text-sm text-accent-foreground disabled:opacity-60"
          >
            {isPending ? "Kaydediliyor…" : submitLabel}
          </button>

          {isDirty && !isPending ? (
            <>
              <span className="text-sm text-foreground-muted">Kaydedilmemiş değişiklik var.</span>
              <button
                type="button"
                onClick={() => {
                  formRef.current?.reset();
                  setDirty(false);
                }}
                className="rounded border border-border px-3 py-2 text-sm"
              >
                Geri al
              </button>
            </>
          ) : null}

          {state.status === "success" && !isDirty && !isPending ? (
            <p role="status" className="text-sm text-emerald-700">
              {state.message ?? "Kaydedildi."}
            </p>
          ) : null}
        </div>
      </form>
    </section>
  );
}
