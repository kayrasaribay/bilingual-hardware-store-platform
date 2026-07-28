"use client";

import { useId } from "react";

/**
 * Erişilebilir form alanı: etiket, yardım metni ve hata mesajı alanla
 * `aria-describedby` üzerinden ilişkilendirilir (şartname 25).
 */
type FieldProps = {
  label: string;
  hint?: string;
  errors?: string[];
  required?: boolean;
  children: (props: {
    id: string;
    "aria-describedby": string | undefined;
    "aria-invalid": boolean | undefined;
  }) => React.ReactNode;
};

export function Field({ label, hint, errors, required, children }: FieldProps) {
  const id = useId();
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

/** Tüm metin girişlerinde aynı görünümü sağlayan ortak sınıflar. */
export const inputClassName =
  "w-full rounded border border-border bg-surface px-3 py-2 text-sm " +
  "focus:outline-2 focus:outline-offset-2 focus:outline-accent " +
  "disabled:cursor-not-allowed disabled:opacity-60 aria-[invalid=true]:border-red-600";

type BaseInputProps = {
  name: string;
  label: string;
  defaultValue?: string;
  hint?: string;
  errors?: string[];
  required?: boolean;
};

export function TextField({
  name,
  type = "text",
  onChange,
  ...rest
}: BaseInputProps & {
  type?: "text" | "email" | "url" | "time" | "date" | "color" | "number";
  onChange?: React.ChangeEventHandler<HTMLInputElement>;
}) {
  return (
    <Field {...rest}>
      {(fieldProps) => (
        <input
          {...fieldProps}
          type={type}
          name={name}
          defaultValue={rest.defaultValue}
          onChange={onChange}
          className={inputClassName}
        />
      )}
    </Field>
  );
}

export function TextAreaField({ name, rows = 3, ...rest }: BaseInputProps & { rows?: number }) {
  return (
    <Field {...rest}>
      {(fieldProps) => (
        <textarea
          {...fieldProps}
          name={name}
          rows={rows}
          defaultValue={rest.defaultValue}
          className={inputClassName}
        />
      )}
    </Field>
  );
}

/** Onay kutusu; etiket kutunun yanında durur. */
export function CheckboxField({
  name,
  label,
  hint,
  defaultChecked,
}: {
  name: string;
  label: string;
  hint?: string;
  defaultChecked?: boolean;
}) {
  const id = useId();

  return (
    <div className="space-y-1">
      <div className="flex items-center gap-2">
        <input
          id={id}
          type="checkbox"
          name={name}
          defaultChecked={defaultChecked}
          className="size-4 accent-accent"
        />
        <label htmlFor={id} className="text-sm font-medium">
          {label}
        </label>
      </div>

      {hint ? <p className="text-xs text-foreground-muted">{hint}</p> : null}
    </div>
  );
}

export function SelectField({
  name,
  options,
  onChange,
  ...rest
}: BaseInputProps & {
  options: { value: string; label: string }[];
  onChange?: React.ChangeEventHandler<HTMLSelectElement>;
}) {
  return (
    <Field {...rest}>
      {(fieldProps) => (
        <select
          {...fieldProps}
          name={name}
          defaultValue={rest.defaultValue}
          onChange={onChange}
          className={inputClassName}
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      )}
    </Field>
  );
}
