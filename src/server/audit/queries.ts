import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db/client";
import { requireAdmin } from "@/server/auth/session";

import { AUDIT_ACTIONS, type AuditAction } from "./service";

/**
 * İşlem kaydı listeleme (şartname 29.3).
 * Yetkilendirme her çağrıda ayrıca doğrulanır (şartname 27.3).
 */

export const AUDIT_LOGS_PER_PAGE = 30;

export type AuditFilters = {
  action: AuditAction | null;
  entityType: string;
  search: string;
  page: number;
};

export type AuditListResult = {
  items: {
    id: string;
    action: string;
    entityType: string;
    entityId: string | null;
    entityLabel: string | null;
    createdAt: Date;
    ipAddress: string | null;
    adminName: string | null;
  }[];
  total: number;
  page: number;
  pageCount: number;
};

export function isAuditAction(value: string): value is AuditAction {
  return (AUDIT_ACTIONS as readonly string[]).includes(value);
}

export async function listAuditLogs(filters: AuditFilters): Promise<AuditListResult> {
  await requireAdmin();

  const where: Prisma.AuditLogWhereInput = {};

  if (filters.action !== null) {
    where.action = filters.action;
  }

  if (filters.entityType !== "") {
    where.entityType = filters.entityType;
  }

  if (filters.search !== "") {
    where.OR = [
      { entityLabel: { contains: filters.search, mode: "insensitive" } },
      { adminUser: { fullName: { contains: filters.search, mode: "insensitive" } } },
    ];
  }

  const page = Math.max(1, filters.page);

  const [total, rows] = await Promise.all([
    prisma.auditLog.count({ where }),
    prisma.auditLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * AUDIT_LOGS_PER_PAGE,
      take: AUDIT_LOGS_PER_PAGE,
      select: {
        id: true,
        action: true,
        entityType: true,
        entityId: true,
        entityLabel: true,
        createdAt: true,
        ipAddress: true,
        adminUser: { select: { fullName: true } },
      },
    }),
  ]);

  return {
    items: rows.map((row) => ({
      id: row.id,
      action: row.action,
      entityType: row.entityType,
      entityId: row.entityId,
      entityLabel: row.entityLabel,
      createdAt: row.createdAt,
      ipAddress: row.ipAddress,
      adminName: row.adminUser?.fullName ?? null,
    })),
    total,
    page,
    pageCount: Math.max(1, Math.ceil(total / AUDIT_LOGS_PER_PAGE)),
  };
}

/** Filtre kutusunda gösterilecek kayıt türleri. */
export async function listAuditEntityTypes(): Promise<string[]> {
  await requireAdmin();

  const rows = await prisma.auditLog.findMany({
    distinct: ["entityType"],
    select: { entityType: true },
    orderBy: { entityType: "asc" },
  });

  return rows.map((row) => row.entityType);
}
