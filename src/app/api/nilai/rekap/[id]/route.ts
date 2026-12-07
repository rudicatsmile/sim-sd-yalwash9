import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireApiAuth } from "@/lib/rbac/guard";
import { validateGradeDeleteAccess } from "@/lib/calculators/nilai-api-helper";
import { writeAuditLog } from "@/lib/audit/audit";

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(req, ["GURU_BIDANG", "GURU_KELAS"]);
  if ("error" in auth) return auth.error;

  const { id } = await context.params;
  const existing = await prisma.nilaiMapel.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Rekap nilai siswa tidak ditemukan." }, { status: 404 });
  }

  const access = await validateGradeDeleteAccess({
    user: auth.user,
    siswaId: existing.siswaId,
    mapelId: existing.mapelId,
    tahunAjaranId: existing.tahunAjaranId,
  });
  if ("error" in access) return access.error;

  const scopeKey = {
    siswaId: existing.siswaId,
    mapelId: existing.mapelId,
    tahunAjaranId: existing.tahunAjaranId,
  };

  const deletedCounts = await prisma.$transaction(async (tx) => {
    const [nf, ns, sts, sas, nm] = await Promise.all([
      tx.nilaiFormatif.deleteMany({ where: scopeKey }),
      tx.nilaiSumatifHarian.deleteMany({ where: scopeKey }),
      tx.nilaiSTS.deleteMany({ where: scopeKey }),
      tx.nilaiSAS.deleteMany({ where: scopeKey }),
      tx.nilaiMapel.deleteMany({ where: scopeKey }),
    ]);
    return {
      formatif: nf.count,
      sumatifHarian: ns.count,
      sts: sts.count,
      sas: sas.count,
      rekap: nm.count,
    };
  });

  await writeAuditLog({
    userId: auth.user.id,
    aksi: "DELETE",
    entitas: "NilaiMapel",
    entitasId: id,
    nilaiSebelum: {
      ...scopeKey,
      nilaiAkhir: Number(existing.nilaiAkhir),
      deletedCounts,
    },
  });

  return NextResponse.json({ ok: true, deletedCounts });
}
