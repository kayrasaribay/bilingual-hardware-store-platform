"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { login } from "@/server/auth/authenticate";

export type LoginFormState = {
  message?: string;
  fieldErrors?: Record<string, string[]>;
};

/** İstemcinin IP adresi ve tarayıcı bilgisi (giriş logu ve oran sınırlama için). */
async function readRequestContext() {
  const headerList = await headers();
  const forwardedFor = headerList.get("x-forwarded-for");

  return {
    ipAddress: forwardedFor?.split(",")[0]?.trim() ?? headerList.get("x-real-ip"),
    userAgent: headerList.get("user-agent"),
  };
}

export async function loginAction(
  _previousState: LoginFormState,
  formData: FormData,
): Promise<LoginFormState> {
  const context = await readRequestContext();

  const result = await login(
    {
      identifier: formData.get("identifier"),
      password: formData.get("password"),
    },
    context,
  );

  if (!result.success) {
    return { message: result.message, fieldErrors: result.fieldErrors };
  }

  // redirect() bir hata fırlatarak çalışır; bu yüzden try/catch dışında çağrılır.
  redirect("/admin");
}
