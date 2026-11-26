import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireApiAuth } from "@/lib/rbac/guard";
import { writeAuditLog } from "@/lib/audit/audit";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(req, ["TU_UMUM", "SUPER_ADMIN"]);
  if ("error" in auth) return auth.error;

  const { id } = await context.params;
  const existing = await prisma.tahunAjaran.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Tahun ajaran tidak ditemukan." }, { status: 404 });
  }

  const body = await req.json().catch(() => ({}));
  const terkunci =
    typeof body?.nilaiTerkunci === "boolean"
      ? body.nilaiTerkunci
      : !existing.nilaiTerkunci;

  const updated = await prisma.tahunAjaran.update({
    where: { id },
    data: { nilaiTerkunci: terkunci },
  });

  await writeAuditLog({
    userId: auth.user.id,
    aksi: "LOCK",
    entitas: "TahunAjaran",
    entitasId: id,
    nilaiSebelum: { nilaiTerkunci: existing.nilaiTerkunci },
    nilaiSesudah: { nilaiTerkunci: updated.nilaiTerkunci },
  });

  return NextResponse.json({ data: updated });
}
