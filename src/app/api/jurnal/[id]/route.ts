import { NextResponse, type NextRequest } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { requireApiAuth } from "@/lib/rbac/guard";
import { jurnalSchema } from "@/lib/validators/fase2";
import { canUserDeleteTugasOrJurnal } from "@/lib/rbac/tugas-jurnal-auth";
import { writeAuditLog } from "@/lib/audit/audit";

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

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(req, ["GURU_KELAS", "GURU_BIDANG"]);
  if ("error" in auth) return auth.error;

  const { id } = await context.params;
  const existing = await prisma.jurnal.findUnique({
    where: { id },
    include: { kelas: { select: { waliKelasId: true } } },
  });
  if (!existing) {
    return NextResponse.json({ error: "Jurnal tidak ditemukan." }, { status: 404 });
  }

  const allowed = canUserDeleteTugasOrJurnal({
    userId: auth.user.id,
    userRole: auth.user.peran,
    pembuatId: existing.pembuatId,
    kelasWaliId: existing.kelas?.waliKelasId,
  });

  if (!allowed) {
    return NextResponse.json(
      { error: "Anda hanya dapat menghapus jurnal yang Anda buat sendiri atau di kelas perwalian Anda." },
      { status: 403 }
    );
  }

  try {
    await prisma.jurnal.delete({ where: { id } });
    await writeAuditLog({
      userId: auth.user.id,
      aksi: "DELETE",
      entitas: "Jurnal",
      entitasId: id,
      nilaiSebelum: {
        bab: existing.bab,
        tanggal: existing.tanggal,
        kelasId: existing.kelasId,
        mapelId: existing.mapelId,
      },
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2025") {
      return NextResponse.json(
        { error: "Jurnal sudah dihapus atau tidak ditemukan." },
        { status: 404 }
      );
    }
    return NextResponse.json(
      { error: "Terjadi kesalahan server saat menghapus jurnal mengajar." },
      { status: 500 }
    );
  }
}
