"use server";

import { redirect } from "next/navigation";

import { recordAudit } from "@/server/audit/service";
import { destroyCurrentSession, getCurrentAdmin } from "@/server/auth/session";

export async function logoutAction(): Promise<void> {
  const admin = await getCurrentAdmin();

  if (admin) {
    await recordAudit({
      action: "auth.logout",
      entityType: "AdminUser",
      entityId: admin.id,
      entityLabel: admin.username,
      adminUserId: admin.id,
    });
  }

  await destroyCurrentSession();
  redirect("/admin/login");
}
