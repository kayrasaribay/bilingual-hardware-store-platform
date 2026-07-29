"use client";

import Link from "next/link";
import { useEffect } from "react";

import { reportError } from "@/lib/error-reporting";

/**
 * Yönetim panelinde beklenmeyen hata (şartname 32.3).
 *
 * Yığın izi yerine: ne başarısız oldu, verinin kaydedilip kaydedilmediği,
 * kullanıcının ne yapabileceği ve destek için istek kimliği gösterilir.
 */
export default function PanelError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    reportError(error, { scope: "admin", digest: error.digest });
  }, [error]);

  return (
    <div className="rounded-card border border-red-300 bg-red-50 p-6 text-red-900">
      <h1 className="text-lg font-semibold">İşlem tamamlanamadı</h1>

      <p className="mt-2 text-sm">
        Beklenmeyen bir hata oluştu. <strong>Son değişikliğiniz kaydedilmemiş olabilir</strong>;
        sayfayı yenileyip bilgilerin güncel olup olmadığını kontrol edin.
      </p>

      <ul className="mt-3 list-disc space-y-1 pl-5 text-sm">
        <li>Sayfayı yenileyin ve işlemi tekrar deneyin.</li>
        <li>Sorun sürerse listeye dönüp kaydı yeniden açın.</li>
        <li>Hata devam ederse aşağıdaki istek kimliğiyle destek isteyin.</li>
      </ul>

      {error.digest ? (
        <p className="mt-3 text-sm">
          Destek istek kimliği: <span className="font-mono">{error.digest}</span>
        </p>
      ) : null}

      <div className="mt-4 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={reset}
          className="rounded bg-accent px-4 py-2 text-sm text-accent-foreground"
        >
          Tekrar dene
        </button>
        <Link href="/admin" className="rounded border border-red-300 px-4 py-2 text-sm">
          Gösterge paneline dön
        </Link>
      </div>
    </div>
  );
}
