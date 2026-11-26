import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireApiAuth } from "@/lib/rbac/guard";
import { pembayaranUpdateSchema } from "@/lib/validators/fase2";
import { writeAuditLog } from "@/lib/audit/audit";

export async function PATCH(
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

  const body = await req.json().catch(() => null);
  const parsed = pembayaranUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Data pembaruan pembayaran tidak valid." },
      { status: 400 }
    );
  }

  const nextTerbayar = parsed.data.nominalTerbayar ?? Number(existing.nominalTerbayar);
  if (nextTerbayar > Number(existing.nominal)) {
    return NextResponse.json(
      { error: "Nominal terbayar tidak boleh melebihi nominal tagihan." },
      { status: 400 }
    );
  }

  const isValidating = parsed.data.status === "TERVALIDASI";
  const updated = await prisma.pembayaran.update({
    where: { id },
    data: {
      nominalTerbayar: parsed.data.nominalTerbayar,
      status: parsed.data.status,
      catatan: parsed.data.catatan === undefined ? undefined : parsed.data.catatan || null,
      tervalidasiOlehId: isValidating ? auth.user.id : existing.tervalidasiOlehId,
      tervalidasiPada: isValidating ? new Date() : existing.tervalidasiPada,
    },
  });

  await writeAuditLog({
    userId: auth.user.id,
    aksi: isValidating ? "VALIDATE" : "UPDATE",
    entitas: "Pembayaran",
    entitasId: id,
    nilaiSebelum: {
      nominalTerbayar: Number(existing.nominalTerbayar),
      status: existing.status,
    },
    nilaiSesudah: {
      nominalTerbayar: Number(updated.nominalTerbayar),
      status: updated.status,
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
