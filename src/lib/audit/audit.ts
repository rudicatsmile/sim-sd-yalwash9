import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";

export async function writeAuditLog(params: {
  userId?: string | null;
  aksi: string;
  entitas: string;
  entitasId: string;
  nilaiSebelum?: Prisma.InputJsonValue | null;
  nilaiSesudah?: Prisma.InputJsonValue | null;
}) {
  return prisma.auditLog.create({
    data: {
      userId: params.userId ?? null,
      aksi: params.aksi,
      entitas: params.entitas,
      entitasId: params.entitasId,
      nilaiSebelum: params.nilaiSebelum ?? undefined,
      nilaiSesudah: params.nilaiSesudah ?? undefined,
    },
  });
}
