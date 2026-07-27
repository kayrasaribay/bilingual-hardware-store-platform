import type { z } from "zod";

/**
 * Zod hatalarını alan adına göre gruplar; formlar hatayı ilgili alanın
 * altında gösterebilir (şartname 29.4).
 */
export function toFieldErrors(issues: z.core.$ZodIssue[]): Record<string, string[]> {
  const fieldErrors: Record<string, string[]> = {};

  for (const issue of issues) {
    const field = issue.path.length > 0 ? issue.path.map(String).join(".") : "form";
    fieldErrors[field] = [...(fieldErrors[field] ?? []), issue.message];
  }

  return fieldErrors;
}
