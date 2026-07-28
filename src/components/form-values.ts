/**
 * Gönderilen form değerlerini geri yazar.
 *
 * React, sunucu eylemi bittiğinde formu otomatik olarak sıfırlar. Bu, başarılı
 * kayıtta istenen davranıştır ama doğrulama hatasında kullanıcının yazdığı
 * değerlerin silinmesine yol açar (Aşama 4'te düzeltilen sorun). Bu yüzden
 * gönderilen değerler saklanır ve hata dönerse alanlara geri yazılır
 * (şartname 41.2).
 *
 * Gizli alanlar ve dosya seçicileri kendi durumlarını koruduğu için atlanır.
 */
function restoreValue(element: Element, values: FormData): void {
  const isField =
    element instanceof HTMLInputElement ||
    element instanceof HTMLTextAreaElement ||
    element instanceof HTMLSelectElement;

  if (!isField || element.name === "" || element.type === "hidden" || element.type === "file") {
    return;
  }

  if (element instanceof HTMLInputElement && element.type === "checkbox") {
    element.checked = values.get(element.name) === "on";
    return;
  }

  if (element instanceof HTMLInputElement && element.type === "radio") {
    element.checked = values.get(element.name) === element.value;
    return;
  }

  const value = values.get(element.name);

  if (typeof value === "string") {
    element.value = value;
  }
}

/** Formdaki tüm alanlara gönderilen değerleri geri yazar. */
export function restoreFormValues(form: HTMLFormElement, values: FormData): void {
  for (const element of Array.from(form.elements)) {
    restoreValue(element, values);
  }
}
