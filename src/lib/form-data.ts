/**
 * `FormData` okuma yardımcıları.
 *
 * Tarayıcı her alanı metin olarak gönderir; şemaya verilmeden önce beklenen
 * temel türe çevrilir. Doğrulama bu dosyada yapılmaz.
 */
export function text(formData: FormData, name: string): string {
  const value = formData.get(name);

  return typeof value === "string" ? value : "";
}

export function checkbox(formData: FormData, name: string): boolean {
  return formData.get(name) === "on";
}

/** Boş bırakılan sayısal alan 0 sayılır; geçersiz giriş şemada yakalanır. */
export function integer(formData: FormData, name: string, fallback = 0): number {
  const raw = text(formData, name).trim();

  if (raw === "") {
    return fallback;
  }

  const parsed = Number(raw);

  return Number.isFinite(parsed) ? parsed : Number.NaN;
}
