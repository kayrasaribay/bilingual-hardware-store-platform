"use client";

import { useActionState, useEffect, useRef, useState } from "react";

import { restoreFormValues } from "@/components/form-values";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { CONTACT_METHODS, INQUIRY_REQUEST_TYPES } from "@/server/inquiries/constants";

/**
 * Halka açık talep formu (şartname 16.1, 16.2, 16.4, 25).
 *
 * İki form aynı davranışı paylaşır: erişilebilir etiketler, alan altında hata
 * mesajı, formun başında hata özeti, çift gönderim engeli, yükleniyor/başarı
 * durumları ve doğrulama hatasında değerlerin korunması. Doğrulama sunucuda
 * yapılır; burada yalnızca dosya ön kontrolü vardır.
 *
 * 21st.dev kataloğundaki "File Dropzone" ve "Field (with error)" bileşenleri
 * incelendi; ikisi de shadcn/ui, Radix ve ek ikon paketleri gerektirdiğinden
 * yalnızca desenleri (seçilen dosya listesi, alanla ilişkili hata metni)
 * projenin kendi bileşenlerine uyarlandı.
 */

export type InquiryFormState = {
  status: "idle" | "success" | "error";
  message?: string;
  fieldErrors?: Record<string, string[]>;
  referenceNumber?: string;
};

export const initialInquiryFormState: InquiryFormState = { status: "idle" };

export type AttachmentPolicy = {
  accept: string;
  extensions: string[];
  maxCount: number;
  maxMb: number;
};

type InquiryFormProps = {
  kind: "bulk" | "contact";
  dictionary: Dictionary;
  action: (state: InquiryFormState, formData: FormData) => Promise<InquiryFormState>;
  /** Formun sunucuda üretildiği zaman; en kısa doldurma süresi kontrolü için. */
  startedAt: number;
  consentText: string;
  privacyUrl: string | null;
  /** Dosya yükleme kapalıysa veya form desteklemiyorsa null. */
  attachments: AttachmentPolicy | null;
};

const inputClassName =
  "w-full rounded border border-border bg-surface px-3 py-2 text-sm " +
  "focus:outline-2 focus:outline-offset-2 focus:outline-accent " +
  "disabled:cursor-not-allowed disabled:opacity-60 aria-[invalid=true]:border-red-600";

export function InquiryForm({
  kind,
  dictionary,
  action,
  startedAt,
  consentText,
  privacyUrl,
  attachments,
}: InquiryFormProps) {
  const [state, formAction, isPending] = useActionState(action, initialInquiryFormState);
  const [selectedFiles, setSelectedFiles] = useState<string[]>([]);
  const [fileError, setFileError] = useState<string | null>(null);
  const [resubmitting, setResubmitting] = useState(false);

  const formRef = useRef<HTMLFormElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const summaryRef = useRef<HTMLDivElement>(null);
  const submitted = useRef<FormData | null>(null);

  const texts = dictionary.forms;
  const isBulk = kind === "bulk";
  const fieldErrors = state.fieldErrors ?? {};

  // Doğrulama hatasında gönderilen değerler geri yazılır ve odak hata
  // özetine taşınır (şartname 25, 41.2).
  useEffect(() => {
    if (state.status !== "error") {
      return;
    }

    const form = formRef.current;
    const values = submitted.current;

    if (form !== null && values !== null) {
      restoreFormValues(form, values);
    }

    summaryRef.current?.focus();
  }, [state]);

  const showSuccess = state.status === "success" && !resubmitting;

  if (showSuccess) {
    return (
      <div
        role="status"
        className="rounded-card border border-emerald-300 bg-emerald-50 p-5 text-emerald-900"
      >
        <h3 className="text-base font-semibold">{texts.successTitle}</h3>
        {state.referenceNumber ? (
          <p className="mt-2 text-sm">
            {texts.successReference} <strong className="font-mono">{state.referenceNumber}</strong>
          </p>
        ) : null}
        <p className="mt-1 text-sm">{texts.successNote}</p>

        <button
          type="button"
          onClick={() => {
            setResubmitting(true);
            setSelectedFiles([]);
            setFileError(null);
          }}
          className="mt-4 rounded border border-emerald-700 px-4 py-2 text-sm"
        >
          {texts.newSubmission}
        </button>
      </div>
    );
  }

  /** Dosya ön kontrolü; sunucu doğrulaması yine de yapılır. */
  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    if (attachments === null) {
      return;
    }

    const files = Array.from(event.target.files ?? []);
    setSelectedFiles(files.map((file) => file.name));

    if (files.length > attachments.maxCount) {
      setFileError(`${texts.fileTooMany} ${attachments.maxCount}`);
      return;
    }

    const maxBytes = attachments.maxMb * 1024 * 1024;
    const tooLarge = files.find((file) => file.size > maxBytes);

    if (tooLarge) {
      setFileError(`${texts.fileTooLarge} ${tooLarge.name}`);
      return;
    }

    const invalid = files.find((file) => {
      const extension = file.name.toLowerCase().split(".").pop() ?? "";

      return !attachments.extensions.includes(extension);
    });

    setFileError(invalid ? `${texts.fileTypeInvalid} ${invalid.name}` : null);
  }

  const errorEntries = Object.entries(fieldErrors).filter(([, messages]) => messages.length > 0);

  return (
    <form
      ref={formRef}
      action={(formData) => {
        submitted.current = formData;
        setResubmitting(false);
        formAction(formData);
      }}
      aria-busy={isPending}
      className="space-y-4"
      noValidate
    >
      {/*
        Sunucuda üretilen zaman damgası (şartname 16.5).
        React sunucu eyleminden sonra formu sıfırladığı için değer `defaultValue`
        ile verilir: sıfırlama sonrası alan kendi başlangıç değerine döner ve
        doğrulama hatasından sonraki gönderim aynı damgayı taşır.
      */}
      <input type="hidden" name="startedAt" defaultValue={startedAt} />

      {/* Honeypot: gerçek kullanıcılar bu alanı görmez ve dolduramaz. */}
      <div aria-hidden="true" className="absolute left-[-9999px] h-0 w-0 overflow-hidden">
        <label htmlFor="talep-website">{texts.honeypotLabel}</label>
        <input
          id="talep-website"
          type="text"
          name="website"
          tabIndex={-1}
          autoComplete="off"
          defaultValue=""
        />
      </div>

      <div
        ref={summaryRef}
        tabIndex={-1}
        role={state.status === "error" ? "alert" : undefined}
        className="focus:outline-2 focus:outline-offset-2 focus:outline-accent"
      >
        {state.status === "error" ? (
          <div className="rounded border border-red-300 bg-red-50 p-3 text-sm text-red-800">
            <p className="font-medium">{state.message ?? texts.genericError}</p>

            {errorEntries.length > 0 ? (
              <>
                <p className="mt-2">{texts.errorSummaryTitle}</p>
                <ul className="mt-1 list-disc space-y-1 pl-5">
                  {errorEntries.map(([field, messages]) => (
                    <li key={field}>
                      <a
                        href={`#talep-${field}`}
                        onClick={() => document.getElementById(`talep-${field}`)?.focus()}
                        className="underline"
                      >
                        {messages.join(" ")}
                      </a>
                    </li>
                  ))}
                </ul>
              </>
            ) : null}
          </div>
        ) : null}
      </div>

      <fieldset disabled={isPending} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <TextInput
            name="fullName"
            label={texts.fullName}
            errors={fieldErrors.fullName}
            required
            autoComplete="name"
          />
          <TextInput
            name="phone"
            label={texts.phone}
            errors={fieldErrors.phone}
            required
            type="tel"
            autoComplete="tel"
          />
          <TextInput
            name="email"
            label={texts.email}
            errors={fieldErrors.email}
            required
            type="email"
            autoComplete="email"
          />
          <TextInput
            name="companyName"
            label={`${texts.companyName} (${texts.optional})`}
            errors={fieldErrors.companyName}
            autoComplete="organization"
          />
        </div>

        {isBulk ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <TextInput
              name="productInterest"
              label={texts.productInterest}
              errors={fieldErrors.productInterest}
              required
            />
            <SelectInput
              name="requestType"
              label={texts.requestType}
              errors={fieldErrors.requestType}
              required
              options={INQUIRY_REQUEST_TYPES.map((value) => ({
                value,
                label: dictionary.requestType[value],
              }))}
            />
            <TextInput
              name="quantity"
              label={`${texts.quantity} (${texts.optional})`}
              hint={texts.quantityHint}
              errors={fieldErrors.quantity}
              inputMode="decimal"
            />
            <SelectInput
              name="preferredContactMethod"
              label={texts.preferredContactMethod}
              errors={fieldErrors.preferredContactMethod}
              required
              options={CONTACT_METHODS.map((value) => ({
                value,
                label: dictionary.contactMethod[value],
              }))}
            />
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            <TextInput name="subject" label={texts.subject} errors={fieldErrors.subject} required />
            <SelectInput
              name="preferredContactMethod"
              label={texts.preferredContactMethod}
              errors={fieldErrors.preferredContactMethod}
              required
              options={CONTACT_METHODS.map((value) => ({
                value,
                label: dictionary.contactMethod[value],
              }))}
            />
          </div>
        )}

        <TextAreaInput
          name="message"
          label={texts.message}
          errors={fieldErrors.message}
          required
          rows={6}
        />

        {isBulk && attachments !== null ? (
          <div className="space-y-1">
            <label htmlFor="talep-attachments" className="block text-sm font-medium">
              {`${texts.attachments} (${texts.optional})`}
            </label>

            <input
              id="talep-attachments"
              ref={fileRef}
              type="file"
              name="attachments"
              multiple
              accept={attachments.accept}
              onChange={handleFileChange}
              aria-describedby="talep-attachments-hint"
              aria-invalid={fileError === null ? undefined : true}
              className="w-full rounded border border-border bg-surface px-3 py-2 text-sm file:mr-3 file:rounded file:border-0 file:bg-surface-muted file:px-3 file:py-1.5 file:text-sm"
            />

            <p id="talep-attachments-hint" className="text-xs text-foreground-muted">
              {`${texts.fileLimits} ${attachments.extensions.join(", ")} · ` +
                `${texts.fileSizeLimit} ${attachments.maxMb} MB · ${attachments.maxCount}`}
            </p>

            {selectedFiles.length > 0 ? (
              <div className="rounded border border-border p-2 text-sm">
                <p className="font-medium">{texts.attachmentsSelected}</p>
                <ul className="mt-1 space-y-0.5 text-foreground-muted">
                  {selectedFiles.map((name) => (
                    <li key={name} className="wrap-break-word">
                      {name}
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  onClick={() => {
                    if (fileRef.current) {
                      fileRef.current.value = "";
                    }

                    setSelectedFiles([]);
                    setFileError(null);
                  }}
                  className="mt-2 rounded border border-border px-3 py-1 text-xs"
                >
                  {texts.attachmentsClear}
                </button>
              </div>
            ) : null}

            {fileError !== null ? (
              <p role="alert" className="text-sm text-red-700">
                {fileError}
              </p>
            ) : null}
          </div>
        ) : null}

        <div className="space-y-1">
          <div className="flex items-start gap-2">
            <input
              id="talep-consent"
              type="checkbox"
              name="consent"
              aria-describedby={fieldErrors.consent ? "talep-consent-error" : undefined}
              aria-invalid={fieldErrors.consent ? true : undefined}
              className="mt-1 size-4 accent-accent"
            />
            <label htmlFor="talep-consent" className="text-sm">
              {consentText}
              {privacyUrl !== null ? (
                <>
                  {" "}
                  <a
                    href={privacyUrl}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="underline"
                  >
                    {texts.privacyLink}
                  </a>
                </>
              ) : null}
              <span aria-hidden="true" className="text-red-700">
                {" *"}
              </span>
            </label>
          </div>

          {fieldErrors.consent ? (
            <p id="talep-consent-error" className="text-sm text-red-700">
              {fieldErrors.consent.join(" ")}
            </p>
          ) : null}
        </div>
      </fieldset>

      <button
        type="submit"
        disabled={isPending || fileError !== null}
        className="rounded bg-accent px-5 py-2.5 text-sm text-accent-foreground disabled:opacity-60"
      >
        {isPending ? texts.submitting : texts.submit}
      </button>
    </form>
  );
}

// --- Alanlar -----------------------------------------------------------------

type BaseFieldProps = {
  name: string;
  label: string;
  hint?: string;
  errors?: string[];
  required?: boolean;
};

/**
 * Etiket, ipucu ve hata mesajı alanla ilişkilendirilir (şartname 25).
 * Kimlikler alan adından türetilir; hata özeti bu kimliklere bağlanır.
 */
function FieldShell({
  name,
  label,
  hint,
  errors,
  required,
  children,
}: BaseFieldProps & {
  children: (props: {
    id: string;
    "aria-describedby": string | undefined;
    "aria-invalid": boolean | undefined;
  }) => React.ReactNode;
}) {
  const id = `talep-${name}`;
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const hasError = Boolean(errors?.length);
  const describedBy = [hint ? hintId : null, hasError ? errorId : null].filter(Boolean).join(" ");

  return (
    <div className="space-y-1">
      <label htmlFor={id} className="block text-sm font-medium">
        {label}
        {required ? (
          <span aria-hidden="true" className="text-red-700">
            {" *"}
          </span>
        ) : null}
      </label>

      {children({
        id,
        "aria-describedby": describedBy === "" ? undefined : describedBy,
        "aria-invalid": hasError ? true : undefined,
      })}

      {hint ? (
        <p id={hintId} className="text-xs text-foreground-muted">
          {hint}
        </p>
      ) : null}

      {hasError ? (
        <p id={errorId} className="text-sm text-red-700">
          {errors?.join(" ")}
        </p>
      ) : null}
    </div>
  );
}

function TextInput({
  type = "text",
  autoComplete,
  inputMode,
  ...rest
}: BaseFieldProps & {
  type?: "text" | "email" | "tel";
  autoComplete?: string;
  inputMode?: "text" | "decimal";
}) {
  return (
    <FieldShell {...rest}>
      {(fieldProps) => (
        <input
          {...fieldProps}
          type={type}
          name={rest.name}
          autoComplete={autoComplete}
          inputMode={inputMode}
          className={inputClassName}
        />
      )}
    </FieldShell>
  );
}

function TextAreaInput({ rows = 4, ...rest }: BaseFieldProps & { rows?: number }) {
  return (
    <FieldShell {...rest}>
      {(fieldProps) => (
        <textarea {...fieldProps} name={rest.name} rows={rows} className={inputClassName} />
      )}
    </FieldShell>
  );
}

function SelectInput({
  options,
  ...rest
}: BaseFieldProps & { options: { value: string; label: string }[] }) {
  return (
    <FieldShell {...rest}>
      {(fieldProps) => (
        <select {...fieldProps} name={rest.name} defaultValue="" className={inputClassName}>
          <option value="" disabled>
            —
          </option>
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      )}
    </FieldShell>
  );
}
