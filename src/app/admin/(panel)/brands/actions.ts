"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import type { FormState } from "@/components/admin/form-section";
import { checkbox, integer, text } from "@/lib/form-data";
import { toFieldErrors } from "@/lib/validation/field-errors";
import { requireAdmin } from "@/server/auth/session";
import { brandSchema } from "@/server/brands/schemas";
import { createBrand, deleteBrand, reorderBrands, updateBrand } from "@/server/brands/service";
import { RuleError } from "@/server/rule-error";

/**
 * Marka sunucu eylemleri (şartname 13.3, 18.6).
 * Doğrulama şemadan, kurallar servis katmanından gelir.
 */
const LIST_PATH = "/admin/brands";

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

export async function saveBrandAction(_state: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();

  const id = text(formData, "id").trim();

  const parsed = brandSchema.safeParse({
    name: text(formData, "name"),
    slug: text(formData, "slug"),
    websiteUrl: text(formData, "websiteUrl"),
    descriptionTr: text(formData, "descriptionTr"),
    descriptionEn: text(formData, "descriptionEn"),
    logoMediaId: text(formData, "logoMediaId"),
    isActive: checkbox(formData, "isActive"),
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
      await createBrand(parsed.data);
    } else {
      await updateBrand(id, parsed.data);
    }
  } catch (error) {
    return toFormState(error);
  }

  revalidatePath(LIST_PATH);
  redirect(`${LIST_PATH}?durum=kaydedildi`);
}

export async function deleteBrandAction(
  id: string,
  _state: FormState,
  _formData: FormData,
): Promise<FormState> {
  await requireAdmin();

  try {
    await deleteBrand(id);
  } catch (error) {
    return toFormState(error);
  }

  revalidatePath(LIST_PATH);
  redirect(`${LIST_PATH}?durum=silindi`);
}

export async function reorderBrandsAction(
  _state: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireAdmin();

  const orderedIds = text(formData, "orderedIds")
    .split(",")
    .map((id) => id.trim())
    .filter((id) => id !== "");

  try {
    await reorderBrands(orderedIds);
  } catch (error) {
    return toFormState(error);
  }

  revalidatePath(LIST_PATH);

  return { status: "success", message: "Sıralama kaydedildi." };
}
