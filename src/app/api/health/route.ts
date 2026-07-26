import { NextResponse } from "next/server";

import { prisma } from "@/lib/db/client";
import { env } from "@/lib/env";

/**
 * Basit sağlık kontrolü. Uygulamanın ayakta olduğunu, ortam değişkenlerinin
 * doğrulandığını ve veritabanına erişilebildiğini gösterir.
 */
export const dynamic = "force-dynamic";

export async function GET() {
  let database: "ok" | "error" = "ok";

  try {
    await prisma.$queryRaw`SELECT 1`;
  } catch {
    // Ayrıntılı hata istemciye sızdırılmaz (şartname 29.4).
    database = "error";
  }

  return NextResponse.json(
    {
      status: database === "ok" ? "ok" : "degraded",
      environment: env.NODE_ENV,
      database,
      timestamp: new Date().toISOString(),
    },
    { status: database === "ok" ? 200 : 503 },
  );
}
