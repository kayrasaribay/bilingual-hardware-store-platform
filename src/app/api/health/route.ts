import { NextResponse } from "next/server";

import { env } from "@/lib/env";

/**
 * Basit sağlık kontrolü. Uygulamanın ayakta olduğunu ve ortam değişkenlerinin
 * doğrulandığını gösterir. Veritabanı kontrolü Aşama 2'de eklenecektir.
 */
export const dynamic = "force-dynamic";

export function GET() {
  return NextResponse.json({
    status: "ok",
    environment: env.NODE_ENV,
    timestamp: new Date().toISOString(),
  });
}
