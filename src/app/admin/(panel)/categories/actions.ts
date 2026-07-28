"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import type { FormState } from "@/components/admin/form-section";
import { checkbox, integer, text } from "@/lib/form-data";
import { toFieldErrors } from "@/lib/validation/field-errors";
import { requireAdmin } from "@/server/auth/session";
import {
  createCategory,
  deleteCategory,
  reorderCategories,
  updateCategory,
} from "@/server/categories/service";
import { categorySchema } from "@/server/categories/schemas";
import { RuleError } from "@/server/rule-error";

/**
 * Kategori sunucu eylemleri (şartname 18.5, 29).
 *
 * Her eylem yetkilendirmeyi ayrıca doğrular, girdiyi şemadan geçirir ve
 * kuralları servis katmanına bırakır. Başarılı kayıt listeye döner; sonuç
 * mesajı adres satırındaki `durum` değeriyle taşınır.
 */
const LIST_PATH = "/admin/categories";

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

export async function saveCategoryAction(
  _state: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireAdmin();

  const id = text(formData, "id").trim();

  const parsed = categorySchema.safeParse({
    nameTr: text(formData, "nameTr"),
    nameEn: text(formData, "nameEn"),
    slugTr: text(formData, "slugTr"),
    slugEn: text(formData, "slugEn"),
    parentId: text(formData, "parentId"),
    shortDescriptionTr: text(formData, "shortDescriptionTr"),
    shortDescriptionEn: text(formData, "shortDescriptionEn"),
    seoTitleTr: text(formData, "seoTitleTr"),
    seoTitleEn: text(formData, "seoTitleEn"),
    seoDescriptionTr: text(formData, "seoDescriptionTr"),
    seoDescriptionEn: text(formData, "seoDescriptionEn"),
    imageMediaId: text(formData, "imageMediaId"),
    isActive: checkbox(formData, "isActive"),
    showOnHome: checkbox(formData, "showOnHome"),
    sortOrder: integer(formData, "sortOrder"),
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: "Gönderilen bilgilerde hata var. Lütfen işaretli alanları düzeltin.",
      fieldErrors: toFieldErrors(parsed.error.issues),
    };
  }

  try {
    if (id === "") {
      await createCategory(parsed.data);
    } else {
      await updateCategory(id, parsed.data);
    }
  } catch (error) {
    return toFormState(error);
  }

  revalidatePath(LIST_PATH);
  redirect(`${LIST_PATH}?durum=kaydedildi`);
}

export async function deleteCategoryAction(
  id: string,
  _state: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireAdmin();

  const transferTo = text(formData, "transferToCategoryId").trim();

  try {
    await deleteCategory(id, transferTo === "" ? null : transferTo);
  } catch (error) {
    return toFormState(error);
  }

  revalidatePath(LIST_PATH);
  redirect(`${LIST_PATH}?durum=silindi`);
}

export async function reorderCategoriesAction(
  parentId: string | null,
  _state: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireAdmin();

  const orderedIds = text(formData, "orderedIds")
    .split(",")
    .map((id) => id.trim())
    .filter((id) => id !== "");

  try {
    await reorderCategories(parentId, orderedIds);
  } catch (error) {
    return toFormState(error);
  }

  revalidatePath(LIST_PATH);

  return { status: "success", message: "Sıralama kaydedildi." };
}
