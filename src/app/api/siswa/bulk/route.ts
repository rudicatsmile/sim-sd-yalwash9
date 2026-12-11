import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireApiAuth } from "@/lib/rbac/guard";
import { isValidJenjangKode } from "@/lib/config/jenjang";
import { writeAuditLog } from "@/lib/audit/audit";
import {
  getSiswaDeleteBlockingReasons,
  siswaBulkActionSchema,
} from "@/lib/validators/siswa-bulk";

export async function POST(req: NextRequest) {
  const auth = await requireApiAuth(req, ["TU_UMUM"]);
  if ("error" in auth) return auth.error;

  const body = await req.json().catch(() => null);
  const parsed = siswaBulkActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Permintaan aksi massal siswa tidak valid." },
      { status: 400 }
    );
  }

  const uniqueIds = Array.from(new Set(parsed.data.siswaIds));

  if (parsed.data.action === "SET_KELAS") {
    const targetKelasId = parsed.data.kelasId?.trim() || null;
    let targetKelasNama: string | null = null;

    if (targetKelasId) {
      const kelas = await prisma.kelas.findUnique({
        where: { id: targetKelasId },
        select: { id: true, nama: true, jenjang: true },
      });
      if (!kelas) {
        return NextResponse.json({ error: "Kelas tujuan tidak ditemukan." }, { status: 404 });
      }
      if (!(await isValidJenjangKode(kelas.jenjang))) {
        return NextResponse.json(
          {
            error:
              "Kelas tujuan berasal dari jenjang yang sedang nonaktif di Master Data Jenjang.",
          },
          { status: 400 }
        );
      }
      targetKelasNama = kelas.nama;
    }

    const updated = await prisma.siswa.updateMany({
      where: { id: { in: uniqueIds } },
      data: { kelasId: targetKelasId },
    });

    await writeAuditLog({
      userId: auth.user.id,
      aksi: "BULK_UPDATE",
      entitas: "Siswa",
      entitasId: targetKelasId ?? "UNASSIGNED",
      nilaiSesudah: {
        updatedCount: updated.count,
        siswaIds: uniqueIds,
        kelasId: targetKelasId,
        kelasNama: targetKelasNama,
      },
    });

    return NextResponse.json({
      updatedCount: updated.count,
      kelasId: targetKelasId,
      kelasNama: targetKelasNama,
    });
  }

  // action === "DELETE"
  const targets = await prisma.siswa.findMany({
    where: { id: { in: uniqueIds } },
    include: {
      _count: {
        select: {
          absensi: true,
          tabungan: true,
          pembayaran: true,
          nilaiFormatif: true,
          nilaiSumatif: true,
          nilaiSTS: true,
          nilaiSAS: true,
          setoranSaliha: true,
          ujianSaliha: true,
          pembelajaranTakhossus: true,
          ujianTakhossus: true,
        },
      },
    },
  });

  if (targets.length === 0) {
    return NextResponse.json({ error: "Data siswa terpilih tidak ditemukan." }, { status: 404 });
  }

  const deletableIds: string[] = [];
  const skipped: Array<{ id: string; nis: string; nama: string; alasan: string }> = [];

  for (const s of targets) {
    const reasons = getSiswaDeleteBlockingReasons(s._count);
    if (reasons.length > 0) {
      skipped.push({
        id: s.id,
        nis: s.nis,
        nama: s.nama,
        alasan: reasons.join(" dan "),
      });
    } else {
      deletableIds.push(s.id);
    }
  }

  let deletedCount = 0;
  if (deletableIds.length > 0) {
    await prisma.$transaction(async (tx) => {
      await tx.relasiWaliSiswa.deleteMany({ where: { siswaId: { in: deletableIds } } });
      await tx.notifikasi.deleteMany({ where: { siswaId: { in: deletableIds } } });
      const res = await tx.siswa.deleteMany({ where: { id: { in: deletableIds } } });
      deletedCount = res.count;
    });

    await writeAuditLog({
      userId: auth.user.id,
      aksi: "BULK_DELETE",
      entitas: "Siswa",
      entitasId: `BATCH_${deletedCount}`,
      nilaiSebelum: {
        deletedIds: deletableIds,
        skippedIds: skipped.map((x) => x.id),
      },
    });
  }

  return NextResponse.json({
    deletedCount,
    skippedCount: skipped.length,
    skipped,
  });
}
