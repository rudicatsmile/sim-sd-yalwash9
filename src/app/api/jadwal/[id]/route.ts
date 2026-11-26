import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireApiAuth } from "@/lib/rbac/guard";

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(req, ["TU_UMUM"]);
  if ("error" in auth) return auth.error;

  const { id } = await context.params;
  const existing = await prisma.jadwalMapel.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Jadwal tidak ditemukan." }, { status: 404 });
  }

  await prisma.jadwalMapel.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
