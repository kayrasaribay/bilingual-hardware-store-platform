import type { ImportJobStatus, ImportRowStatus } from "@/generated/prisma/client";

/**
 * İçe aktarma ekranlarının ortak etiketleri (şartname 18.1).
 * Panelde teknik enum değerleri değil, Türkçe karşılıkları gösterilir.
 */
export const IMPORT_STATUS_LABELS: Record<ImportJobStatus, string> = {
  VALIDATED: "Onay bekliyor",
  APPLIED: "Uygulandı",
  CANCELLED: "İptal edildi",
  FAILED: "Başarısız",
};

export function importStatusTone(status: ImportJobStatus) {
  if (status === "APPLIED") return "positive" as const;
  if (status === "VALIDATED") return "warning" as const;

  return "muted" as const;
}

/** Satır durumları; onay öncesi planı, onay sonrası sonucu anlatır. */
export const ROW_STATUS_LABELS: Record<ImportRowStatus, string> = {
  CREATE: "Oluşturulacak",
  UPDATE: "Güncellenecek",
  SKIP: "Atlanacak",
  ERROR: "Hatalı",
  CREATED: "Oluşturuldu",
  UPDATED: "Güncellendi",
};

export function rowStatusTone(status: ImportRowStatus) {
  if (status === "ERROR") return "warning" as const;
  if (status === "CREATED" || status === "UPDATED") return "positive" as const;
  if (status === "SKIP") return "muted" as const;

  return "neutral" as const;
}
