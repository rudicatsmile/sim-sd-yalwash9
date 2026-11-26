import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireApiAuth } from "@/lib/rbac/guard";
import { jurnalSchema } from "@/lib/validators/fase2";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(req, ["GURU_KELAS", "GURU_BIDANG"]);
  if ("error" in auth) return auth.error;

  const { id } = await context.params;
  const existing = await prisma.jurnal.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Jurnal tidak ditemukan." }, { status: 404 });
  }

  if (existing.pembuatId !== auth.user.id) {
    return NextResponse.json(
      { error: "Anda hanya dapat mengubah jurnal yang Anda buat sendiri." },
      { status: 403 }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = jurnalSchema.partial().safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Data pembaruan jurnal tidak valid." },
      { status: 400 }
    );
  }

  const updated = await prisma.jurnal.update({
    where: { id },
    data: {
      bab: parsed.data.bab,
      kegiatan: parsed.data.kegiatan,
      kejadianLuarBiasa:
        parsed.data.kejadianLuarBiasa === undefined
          ? undefined
          : parsed.data.kejadianLuarBiasa || null,
      tanggal: parsed.data.tanggal ? new Date(parsed.data.tanggal) : undefined,
    },
  });

  return NextResponse.json({ data: updated });
}
