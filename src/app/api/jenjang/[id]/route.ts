import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireApiAuth } from "@/lib/rbac/guard";
import {
  ensureJenjangTableAndSeeded,
  jenjangUpdateSchema,
  syncDefaultKelasForActiveJenjang,
} from "@/lib/config/jenjang";
import { writeAuditLog } from "@/lib/audit/audit";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(req, ["TU_UMUM"]);
  if ("error" in auth) return auth.error;

  await ensureJenjangTableAndSeeded();
  const { id } = await context.params;
  const body = await req.json().catch(() => null);
  const parsed = jenjangUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Data jenjang tidak valid." },
      { status: 400 }
    );
  }

  const existing = await prisma.jenjang.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Data jenjang tidak ditemukan." }, { status: 404 });
  }

  const nextKode = parsed.data.kode ?? existing.kode;
  if (nextKode !== existing.kode) {
    const duplicate = await prisma.jenjang.findUnique({ where: { kode: nextKode } });
    if (duplicate) {
      return NextResponse.json(
        { error: `Kode jenjang "${nextKode}" sudah digunakan.` },
        { status: 409 }
      );
    }
  }

  const updated = await prisma.$transaction(async (tx) => {
    const saved = await tx.jenjang.update({
      where: { id },
      data: {
        kode: nextKode,
        nama: parsed.data.nama ?? existing.nama,
        urutan: parsed.data.urutan ?? existing.urutan,
        isAktif: parsed.data.isAktif ?? existing.isAktif,
      },
    });

    if (nextKode !== existing.kode) {
      await Promise.all([
        tx.kelas.updateMany({
          where: { jenjang: existing.kode },
          data: { jenjang: nextKode },
        }),
        tx.mataPelajaran.updateMany({
          where: { jenjang: existing.kode },
          data: { jenjang: nextKode },
        }),
        tx.bobotNilaiConfig.updateMany({
          where: { jenjang: existing.kode },
          data: { jenjang: nextKode },
        }),
      ]);
    }

    return saved;
  });

  if (updated.isAktif) {
    await syncDefaultKelasForActiveJenjang();
  }

  await writeAuditLog({
    userId: auth.user.id,
    aksi: "UPDATE",
    entitas: "Jenjang",
    entitasId: id,
    nilaiSebelum: existing,
    nilaiSesudah: updated,
  });

  return NextResponse.json({ data: updated });
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(req, ["TU_UMUM"]);
  if ("error" in auth) return auth.error;

  await ensureJenjangTableAndSeeded();
  const { id } = await context.params;
  const existing = await prisma.jenjang.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Data jenjang tidak ditemukan." }, { status: 404 });
  }

  const [kelasCount, mapelCount, bobotCount] = await Promise.all([
    prisma.kelas.count({ where: { jenjang: existing.kode } }),
    prisma.mataPelajaran.count({ where: { jenjang: existing.kode } }),
    prisma.bobotNilaiConfig.count({ where: { jenjang: existing.kode } }),
  ]);

  if (kelasCount > 0 || mapelCount > 0 || bobotCount > 0) {
    return NextResponse.json(
      {
        error: `Jenjang "${existing.kode}" masih digunakan oleh ${kelasCount} kelas, ${mapelCount} mapel, dan ${bobotCount} konfigurasi bobot. Nonaktifkan saja bila tidak ingin ditampilkan di form baru.`,
      },
      { status: 409 }
    );
  }

  await prisma.jenjang.delete({ where: { id } });

  await writeAuditLog({
    userId: auth.user.id,
    aksi: "DELETE",
    entitas: "Jenjang",
    entitasId: id,
    nilaiSebelum: existing,
  });

  return NextResponse.json({ success: true, message: "Data jenjang berhasil dihapus." });
}
