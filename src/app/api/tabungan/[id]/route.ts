import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireApiAuth } from "@/lib/rbac/guard";
import { tabunganEditTuSchema } from "@/lib/validators/fase2";
import { writeAuditLog } from "@/lib/audit/audit";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(req, ["TU_KEUANGAN"]);
  if ("error" in auth) return auth.error;

  const { id } = await context.params;
  const existing = await prisma.tabungan.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Catatan tabungan tidak ditemukan." }, { status: 404 });
  }

  const body = await req.json().catch(() => null);
  const parsed = tabunganEditTuSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Data pembaruan tabungan tidak valid." },
      { status: 400 }
    );
  }

  const updated = await prisma.tabungan.update({
    where: { id },
    data: {
      nominal: parsed.data.nominal ?? existing.nominal,
      ceklisKesesuaian: parsed.data.ceklisKesesuaian,
      catatan:
        parsed.data.catatan === undefined ? existing.catatan : parsed.data.catatan || null,
      divalidasiOlehId: auth.user.id,
      divalidasiPada: new Date(),
    },
  });

  await writeAuditLog({
    userId: auth.user.id,
    aksi: "UPDATE",
    entitas: "Tabungan",
    entitasId: id,
    nilaiSebelum: {
      nominal: Number(existing.nominal),
      ceklisKesesuaian: existing.ceklisKesesuaian,
      catatan: existing.catatan,
    },
    nilaiSesudah: {
      nominal: Number(updated.nominal),
      ceklisKesesuaian: updated.ceklisKesesuaian,
      catatan: updated.catatan,
    },
  });

  return NextResponse.json({
    data: { ...updated, nominal: Number(updated.nominal) },
  });
}
