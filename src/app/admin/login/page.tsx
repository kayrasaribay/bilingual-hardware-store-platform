import { redirect } from "next/navigation";

import { getCurrentAdmin } from "@/server/auth/session";

import { LoginForm } from "./login-form";

export const metadata = {
  title: "Yönetim Paneli Girişi",
};

export default async function AdminLoginPage() {
  // Oturumu açık olan kullanıcı doğrudan panele gider.
  if (await getCurrentAdmin()) {
    redirect("/admin");
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center p-6">
      <h1 className="mb-6 text-xl font-semibold">Yönetim Paneli</h1>
      <LoginForm />
    </main>
  );
}
