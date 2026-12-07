import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireApiAuth } from "@/lib/rbac/guard";
import { validateGradeDeleteAccess } from "@/lib/calculators/nilai-api-helper";
import { recalculateNilaiMapelForStudent } from "@/lib/calculators/nilai";
import { writeAuditLog } from "@/lib/audit/audit";

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(req, ["GURU_BIDANG", "GURU_KELAS"]);
  if ("error" in auth) return auth.error;

  const { id } = await context.params;
  const existing = await prisma.nilaiSumatifHarian.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json(
      { error: "Catatan nilai sumatif harian tidak ditemukan." },
      { status: 404 }
    );
  }

  const access = await validateGradeDeleteAccess({
    user: auth.user,
    siswaId: existing.siswaId,
    mapelId: existing.mapelId,
    tahunAjaranId: existing.tahunAjaranId,
  });
  if ("error" in access) return access.error;

  await prisma.$transaction(async (tx) => {
    await tx.nilaiSumatifHarian.delete({ where: { id } });
    await recalculateNilaiMapelForStudent(tx, {
      siswaId: existing.siswaId,
      mapelId: existing.mapelId,
      tahunAjaranId: existing.tahunAjaranId,
    });
  });

  await writeAuditLog({
    userId: auth.user.id,
    aksi: "DELETE",
    entitas: "NilaiSumatifHarian",
    entitasId: id,
    nilaiSebelum: {
      siswaId: existing.siswaId,
      mapelId: existing.mapelId,
      bab: existing.bab,
      nilai: Number(existing.nilai),
    },
  });

  return NextResponse.json({ ok: true });
}
