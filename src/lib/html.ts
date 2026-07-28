/**
 * HTML kaçışı (şartname 27.4).
 *
 * Kullanıcı girdisi HTML olarak doğrudan render edilmez. React sayfalarda bunu
 * kendiliğinden yapar; e-posta gövdesi gibi elle üretilen HTML metinlerinde
 * bu yardımcı kullanılır.
 */
const ESCAPES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => ESCAPES[character] ?? character);
}

/**
 * E-posta başlığına yazılacak metni tek satıra indirger (şartname 27.6).
 * Satır sonu karakterleri başlık enjeksiyonuna izin verdiği için temizlenir.
 */
export function singleLine(value: string): string {
  return value.replace(/[\r\n]+/g, " ").trim();
}
