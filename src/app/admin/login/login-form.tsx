"use client";

import { useActionState } from "react";

import { loginAction, type LoginFormState } from "./actions";

const initialState: LoginFormState = {};

/**
 * Giriş formu. Tasarım sade tutulmuştur; panelin görsel kabuğu Aşama 4'te
 * ele alınacaktır.
 */
export function LoginForm() {
  const [state, formAction, isPending] = useActionState(loginAction, initialState);

  return (
    <form action={formAction} className="space-y-4" noValidate>
      {state.message ? (
        <p
          role="alert"
          className="rounded border border-red-300 bg-red-50 p-3 text-sm text-red-800"
        >
          {state.message}
        </p>
      ) : null}

      <div className="space-y-1">
        <label htmlFor="identifier" className="block text-sm font-medium">
          Kullanıcı adı veya e-posta
        </label>
        <input
          id="identifier"
          name="identifier"
          type="text"
          autoComplete="username"
          required
          aria-describedby={state.fieldErrors?.identifier ? "identifier-error" : undefined}
          className="w-full rounded border border-[var(--color-border)] px-3 py-2"
        />
        {state.fieldErrors?.identifier ? (
          <p id="identifier-error" className="text-sm text-red-700">
            {state.fieldErrors.identifier.join(" ")}
          </p>
        ) : null}
      </div>

      <div className="space-y-1">
        <label htmlFor="password" className="block text-sm font-medium">
          Parola
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          aria-describedby={state.fieldErrors?.password ? "password-error" : undefined}
          className="w-full rounded border border-[var(--color-border)] px-3 py-2"
        />
        {state.fieldErrors?.password ? (
          <p id="password-error" className="text-sm text-red-700">
            {state.fieldErrors.password.join(" ")}
          </p>
        ) : null}
      </div>

      <button
        type="submit"
        disabled={isPending}
        className="w-full rounded bg-[var(--color-accent)] px-4 py-2 text-[var(--color-accent-foreground)] disabled:opacity-60"
      >
        {isPending ? "Giriş yapılıyor…" : "Giriş Yap"}
      </button>
    </form>
  );
}
