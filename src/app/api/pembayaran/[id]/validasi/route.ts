import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireApiAuth } from "@/lib/rbac/guard";
import { writeAuditLog } from "@/lib/audit/audit";

async function handleValidate(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(req, ["TU_KEUANGAN"]);
  if ("error" in auth) return auth.error;

  const { id } = await context.params;
  const existing = await prisma.pembayaran.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Catatan pembayaran tidak ditemukan." }, { status: 404 });
  }

  const updated = await prisma.pembayaran.update({
    where: { id },
    data: {
      status: "TERVALIDASI",
      tervalidasiOlehId: auth.user.id,
      tervalidasiPada: new Date(),
    },
  });

  await writeAuditLog({
    userId: auth.user.id,
    aksi: "VALIDATE",
    entitas: "Pembayaran",
    entitasId: id,
    nilaiSebelum: { status: existing.status },
    nilaiSesudah: {
      status: updated.status,
      tervalidasiOlehId: auth.user.id,
    },
  });

  return NextResponse.json({
    data: {
      ...updated,
      nominal: Number(updated.nominal),
      nominalTerbayar: Number(updated.nominalTerbayar),
    },
  });
}

export const POST = handleValidate;
export const PATCH = handleValidate;
