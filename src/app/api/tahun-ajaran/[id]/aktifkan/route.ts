import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireApiAuth } from "@/lib/rbac/guard";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(req, ["TU_UMUM"]);
  if ("error" in auth) return auth.error;

  const { id } = await context.params;
  const target = await prisma.tahunAjaran.findUnique({ where: { id } });
  if (!target) {
    return NextResponse.json({ error: "Tahun ajaran tidak ditemukan." }, { status: 404 });
  }

  const updated = await prisma.$transaction(async (tx) => {
    await tx.tahunAjaran.updateMany({ data: { isAktif: false } });
    return tx.tahunAjaran.update({ where: { id }, data: { isAktif: true } });
  });

  return NextResponse.json({ data: updated });
}
