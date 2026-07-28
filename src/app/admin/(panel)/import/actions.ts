"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import type { FormState } from "@/components/admin/form-section";
import { checkbox, text } from "@/lib/form-data";
import { toFieldErrors } from "@/lib/validation/field-errors";
import { requireAdmin } from "@/server/auth/session";
import { importOptionsSchema } from "@/server/import/rows";
import { MAX_IMPORT_MB } from "@/server/import/constants";
import {
  applyImportJob,
  cancelImportJob,
  validateImportFile,
  type ValidateRejection,
} from "@/server/import/service";
import { RuleError } from "@/server/rule-error";

/**
 * İçe aktarma sunucu eylemleri (şartname 21.6, 29.3).
 *
 * Her eylem yetkilendirmeyi ayrıca doğrular (şartname 27.3). Dosya yükleme
 * yalnızca doğrulama yapar; ürünler ancak onay eyleminden sonra yazılır.
 */
const LIST_PATH = "/admin/import";

function toFormState(error: unknown): FormState {
  if (error instanceof RuleError) {
    return {
      status: "error",
      message: error.message,
      fieldErrors: { [error.field]: [error.message] },
    };
  }

  throw error;
}

/** Dosya reddedilme nedenini yöneticinin anlayacağı bir cümleye çevirir. */
function rejectionMessage(rejection: ValidateRejection): string {
  switch (rejection.reason) {
    case "empty":
      return "Dosya boş. Lütfen içinde veri bulunan bir dosya seçin.";
    case "too-large":
      return `Dosya boyutu ${rejection.limitMb} MB sınırını aşıyor.`;
    case "unsupported":
      return "Yalnızca .xlsx ve .csv dosyaları desteklenir. .xls dosyasını Excel'de .xlsx olarak kaydedin.";
    case "unreadable":
      return `Dosya okunamadı: ${rejection.message}`;
    case "no-rows":
      return "Dosyada başlık satırının altında veri bulunamadı.";
    case "missing-columns":
      return `Zorunlu sütunlar eksik: ${rejection.columns.join(", ")}. Şablonu indirip karşılaştırın.`;
    case "too-many-rows":
      return `Bir dosyada en fazla ${rejection.limit} satır işlenebilir. Dosyayı bölerek yükleyin.`;
    default:
      return "Dosya işlenemedi.";
  }
}

/** Adım 1–6: dosyayı okur, doğrular ve önizleme için iş kaydı üretir. */
export async function validateImportAction(
  _state: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireAdmin();

  const file = formData.get("file");

  if (!(file instanceof File) || file.size === 0) {
    return {
      status: "error",
      message: "Önce bir dosya seçin.",
      fieldErrors: { file: [`En fazla ${MAX_IMPORT_MB} MB, .xlsx veya .csv.`] },
    };
  }

  const options = importOptionsSchema.safeParse({
    mode: text(formData, "mode"),
    createMissingCategories: checkbox(formData, "createMissingCategories"),
    createMissingBrands: checkbox(formData, "createMissingBrands"),
  });

  if (!options.success) {
    return {
      status: "error",
      message: "Gönderilen bilgilerde hata var. Lütfen işaretli alanları düzeltin.",
      fieldErrors: toFieldErrors(options.error.issues),
    };
  }

  let jobId: string;

  try {
    const result = await validateImportFile(file, options.data);

    if (!result.accepted) {
      return {
        status: "error",
        message: rejectionMessage(result.rejection),
        fieldErrors: { file: [rejectionMessage(result.rejection)] },
      };
    }

    jobId = result.jobId;
  } catch (error) {
    return toFormState(error);
  }

  revalidatePath(LIST_PATH);
  redirect(`${LIST_PATH}/${jobId}`);
}

/** Adım 7–9: kullanıcı onayından sonra ürünleri yazar. */
export async function applyImportAction(
  jobId: string,
  _state: FormState,
  _formData: FormData,
): Promise<FormState> {
  await requireAdmin();

  try {
    await applyImportJob(jobId);
  } catch (error) {
    return toFormState(error);
  }

  revalidatePath(LIST_PATH);
  revalidatePath("/admin/products");
  redirect(`${LIST_PATH}/${jobId}?sonuc=uygulandi`);
}

export async function cancelImportAction(
  jobId: string,
  _state: FormState,
  _formData: FormData,
): Promise<FormState> {
  await requireAdmin();

  try {
    await cancelImportJob(jobId);
  } catch (error) {
    return toFormState(error);
  }

  revalidatePath(LIST_PATH);
  redirect(`${LIST_PATH}?sonuc=iptal`);
}
