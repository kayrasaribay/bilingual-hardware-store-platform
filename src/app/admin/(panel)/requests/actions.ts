"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import type { FormState } from "@/components/admin/form-section";
import { text } from "@/lib/form-data";
import { requireAdmin } from "@/server/auth/session";
import { INQUIRY_STATUS_LABELS, isInquiryStatus } from "@/server/inquiries/constants";
import {
  addInternalNote,
  applyBulkStatus,
  changeInquiryStatus,
  setInquiryArchived,
} from "@/server/inquiries/service";
import { RuleError } from "@/server/rule-error";

/**
 * Talep yönetimi sunucu eylemleri (şartname 17, 29.3).
 * Her eylem yetkilendirmeyi ayrıca doğrular; kurallar servis katmanındadır
 * (şartname 27.3).
 */
const LIST_PATH = "/admin/requests";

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

export async function changeInquiryStatusAction(
  id: string,
  _state: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireAdmin();

  let status;

  try {
    status = await changeInquiryStatus(id, {
      toStatus: text(formData, "toStatus"),
      note: text(formData, "note"),
    });
  } catch (error) {
    return toFormState(error);
  }

  revalidatePath(LIST_PATH);
  revalidatePath(`${LIST_PATH}/${id}`);

  // Mesaj yapılan işlemi açıkça belirtir (şartname 41.5).
  return {
    status: "success",
    message: `Talep ${INQUIRY_STATUS_LABELS[status]} olarak işaretlendi.`,
  };
}

export async function addInternalNoteAction(
  id: string,
  _state: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireAdmin();

  try {
    await addInternalNote(id, { body: text(formData, "body") });
  } catch (error) {
    return toFormState(error);
  }

  revalidatePath(`${LIST_PATH}/${id}`);

  return { status: "success", message: "İç not eklendi." };
}

export async function archiveInquiryAction(
  id: string,
  _state: FormState,
  _formData: FormData,
): Promise<FormState> {
  await requireAdmin();

  try {
    await setInquiryArchived(id, true);
  } catch (error) {
    return toFormState(error);
  }

  revalidatePath(LIST_PATH);
  redirect(`${LIST_PATH}?sonuc=arsivlendi`);
}

export async function restoreInquiryAction(
  id: string,
  _state: FormState,
  _formData: FormData,
): Promise<FormState> {
  await requireAdmin();

  try {
    await setInquiryArchived(id, false);
  } catch (error) {
    return toFormState(error);
  }

  revalidatePath(LIST_PATH);
  revalidatePath(`${LIST_PATH}/${id}`);

  return { status: "success", message: "Talep arşivden çıkarıldı." };
}

export async function bulkInquiryStatusAction(
  _state: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireAdmin();

  const toStatus = text(formData, "bulkStatus");
  const ids = formData.getAll("selectedIds").filter((id): id is string => typeof id === "string");

  if (!isInquiryStatus(toStatus)) {
    return { status: "error", message: "Önce uygulanacak durumu seçin." };
  }

  try {
    const { changed, skipped } = await applyBulkStatus(ids, toStatus);

    revalidatePath(LIST_PATH);

    return {
      status: "success",
      message:
        skipped > 0
          ? `${changed} talep ${INQUIRY_STATUS_LABELS[toStatus]} olarak işaretlendi. ${skipped} talep atlandı.`
          : `${changed} talep ${INQUIRY_STATUS_LABELS[toStatus]} olarak işaretlendi.`,
    };
  } catch (error) {
    return toFormState(error);
  }
}
