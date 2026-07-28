"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import type { FormState } from "@/components/admin/form-section";
import { checkbox, integer, text } from "@/lib/form-data";
import { toFieldErrors } from "@/lib/validation/field-errors";
import { requireAdmin } from "@/server/auth/session";
import { productSchema } from "@/server/products/schemas";
import {
  applyBulkAction,
  archiveProduct,
  createProduct,
  deleteProduct,
  duplicateProduct,
  updateProduct,
  BULK_ACTIONS,
  type BulkAction,
} from "@/server/products/service";
import { RuleError } from "@/server/rule-error";

/**
 * Ürün sunucu eylemleri (şartname 18.4, 29).
 * Her eylem yetkilendirmeyi ayrıca doğrular; kurallar servis katmanındadır.
 */
const LIST_PATH = "/admin/products";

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

/** Her satırı ayrı madde kabul eden çok satırlı alanları listeye çevirir. */
function lines(formData: FormData, name: string): string[] {
  return text(formData, name)
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line !== "");
}

/** Görsel ve teknik özellik listeleri tek gizli alanda JSON olarak gelir. */
function jsonList(formData: FormData, name: string): unknown[] {
  const raw = text(formData, name).trim();

  if (raw === "") {
    return [];
  }

  try {
    const parsed: unknown = JSON.parse(raw);

    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function saveProductAction(_state: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();

  const id = text(formData, "id").trim();

  const parsed = productSchema.safeParse({
    nameTr: text(formData, "nameTr"),
    nameEn: text(formData, "nameEn"),
    slugTr: text(formData, "slugTr"),
    slugEn: text(formData, "slugEn"),
    categoryId: text(formData, "categoryId"),
    brandId: text(formData, "brandId"),
    sku: text(formData, "sku"),
    externalId: text(formData, "externalId"),
    stockStatus: text(formData, "stockStatus"),
    salesUnit: text(formData, "salesUnit"),
    customUnitTr: text(formData, "customUnitTr"),
    customUnitEn: text(formData, "customUnitEn"),
    shortDescriptionTr: text(formData, "shortDescriptionTr"),
    shortDescriptionEn: text(formData, "shortDescriptionEn"),
    descriptionTr: text(formData, "descriptionTr"),
    descriptionEn: text(formData, "descriptionEn"),
    usageAreasTr: lines(formData, "usageAreasTr"),
    usageAreasEn: lines(formData, "usageAreasEn"),
    seoTitleTr: text(formData, "seoTitleTr"),
    seoTitleEn: text(formData, "seoTitleEn"),
    seoDescriptionTr: text(formData, "seoDescriptionTr"),
    seoDescriptionEn: text(formData, "seoDescriptionEn"),
    images: jsonList(formData, "images"),
    specifications: jsonList(formData, "specifications"),
    isFeatured: checkbox(formData, "isFeatured"),
    isActive: checkbox(formData, "isActive"),
    publicationStatus: text(formData, "publicationStatus"),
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
      await createProduct(parsed.data);
    } else {
      await updateProduct(id, parsed.data);
    }
  } catch (error) {
    return toFormState(error);
  }

  revalidatePath(LIST_PATH);
  redirect(`${LIST_PATH}?sonuc=kaydedildi`);
}

export async function archiveProductAction(
  id: string,
  _state: FormState,
  _formData: FormData,
): Promise<FormState> {
  await requireAdmin();

  try {
    await archiveProduct(id);
  } catch (error) {
    return toFormState(error);
  }

  revalidatePath(LIST_PATH);
  redirect(`${LIST_PATH}?sonuc=arsivlendi`);
}

export async function deleteProductAction(
  id: string,
  _state: FormState,
  _formData: FormData,
): Promise<FormState> {
  await requireAdmin();

  try {
    await deleteProduct(id);
  } catch (error) {
    return toFormState(error);
  }

  revalidatePath(LIST_PATH);
  redirect(`${LIST_PATH}?sonuc=silindi`);
}

export async function duplicateProductAction(
  id: string,
  _state: FormState,
  _formData: FormData,
): Promise<FormState> {
  await requireAdmin();

  let newId: string;

  try {
    newId = await duplicateProduct(id);
  } catch (error) {
    return toFormState(error);
  }

  revalidatePath(LIST_PATH);
  redirect(`${LIST_PATH}/${newId}?sonuc=cogaltildi`);
}

function isBulkAction(value: string): value is BulkAction {
  return (BULK_ACTIONS as readonly string[]).includes(value);
}

export async function bulkProductAction(_state: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();

  const action = text(formData, "bulkAction");
  const ids = formData.getAll("selectedIds").filter((id): id is string => typeof id === "string");

  if (!isBulkAction(action)) {
    return { status: "error", message: "Önce bir toplu işlem seçin." };
  }

  try {
    const { changed, skipped } = await applyBulkAction(action, ids);

    revalidatePath(LIST_PATH);

    return {
      status: "success",
      message:
        skipped > 0
          ? `${changed} ürün güncellendi. ${skipped} ürün zorunlu alanları eksik olduğu için atlandı.`
          : `${changed} ürün güncellendi.`,
    };
  } catch (error) {
    return toFormState(error);
  }
}
