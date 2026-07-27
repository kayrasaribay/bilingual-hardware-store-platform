/**
 * İş kuralı ihlali.
 *
 * Şema doğrulamasından geçen ama veritabanındaki duruma göre kabul
 * edilemeyen girdiler için kullanılır (kullanılmış slug, iki seviyeyi aşan
 * hiyerarşi, bağlı kaydı olan kaydın silinmesi gibi). Sunucu eylemi bu hatayı
 * yakalayıp kullanıcıya ilgili alanın altında gösterir.
 */
export class RuleError extends Error {
  readonly field: string;

  constructor(message: string, field = "form") {
    super(message);
    this.name = "RuleError";
    this.field = field;
  }
}
