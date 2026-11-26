import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireApiAuth } from "@/lib/rbac/guard";
import { writeAuditLog } from "@/lib/audit/audit";

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(req, ["TU_UMUM"]);
  if ("error" in auth) return auth.error;

  const { id } = await context.params;
  const existing = await prisma.relasiWaliSiswa.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Relasi tidak ditemukan." }, { status: 404 });
  }

  await prisma.relasiWaliSiswa.delete({ where: { id } });
  await writeAuditLog({
    userId: auth.user.id,
    aksi: "DELETE",
    entitas: "RelasiWaliSiswa",
    entitasId: id,
    nilaiSebelum: existing,
  });

  return NextResponse.json({ ok: true });
}
