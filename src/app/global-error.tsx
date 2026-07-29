"use client";

import { useEffect } from "react";

import { reportError } from "@/lib/error-reporting";
import "@/styles/globals.css";

/**
 * Kök yerleşim de dahil her şeyin başarısız olduğu durum (şartname 32.2).
 *
 * Bu bileşen kendi `<html>` ve `<body>` etiketlerini üretir ve sözlüğe
 * bağlı değildir; çeviri altyapısı yüklenemese bile çalışmalıdır.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    reportError(error, { scope: "global", digest: error.digest });
  }, [error]);

  return (
    <html lang="tr">
      <body>
        <main
          style={{
            maxWidth: "40rem",
            margin: "0 auto",
            padding: "4rem 1rem",
            textAlign: "center",
            fontFamily: "system-ui, sans-serif",
          }}
        >
          <p>500</p>
          <h1>Beklenmeyen bir hata oluştu</h1>
          <p>İşlem tamamlanamadı. Kısa bir süre sonra tekrar deneyebilirsiniz.</p>
          {error.digest ? <p>Destek istek kimliği: {error.digest}</p> : null}
          <button
            type="button"
            onClick={reset}
            style={{ marginTop: "1rem", padding: "0.5rem 1rem" }}
          >
            Tekrar dene
          </button>
        </main>
      </body>
    </html>
  );
}
