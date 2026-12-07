import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { checkParentStudentRelation, requireApiAuth } from "@/lib/rbac/guard";
import { siswaSchema } from "@/lib/validators/fase1";
import { writeAuditLog } from "@/lib/audit/audit";
import { isValidJenjangKode } from "@/lib/config/jenjang";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(req);
  if ("error" in auth) return auth.error;

  const { id } = await context.params;
  if (auth.user.peran === "ORANG_TUA") {
    const allowed = await checkParentStudentRelation(auth.user.id, id);
    if (!allowed) {
      return NextResponse.json(
        { error: "Anda tidak memiliki akses ke data siswa ini." },
        { status: 403 }
      );
    }
  }

  const siswa = await prisma.siswa.findUnique({
    where: { id },
    include: {
      kelas: { select: { id: true, nama: true, jenjang: true } },
      relasiWali: {
        include: {
          user: { select: { id: true, nama: true, kontak: true } },
        },
      },
    },
  });

  if (!siswa) {
    return NextResponse.json({ error: "Siswa tidak ditemukan." }, { status: 404 });
  }

  return NextResponse.json({ data: siswa });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(req, ["TU_UMUM"]);
  if ("error" in auth) return auth.error;

  const { id } = await context.params;
  const existing = await prisma.siswa.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Siswa tidak ditemukan." }, { status: 404 });
  }

  const body = await req.json().catch(() => null);
  const parsed = siswaSchema.partial().safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Data pembaruan siswa tidak valid." },
      { status: 400 }
    );
  }

  if (parsed.data.nis || parsed.data.nisn) {
    const dup = await prisma.siswa.findFirst({
      where: {
        id: { not: id },
        OR: [
          ...(parsed.data.nis ? [{ nis: parsed.data.nis }] : []),
          ...(parsed.data.nisn ? [{ nisn: parsed.data.nisn }] : []),
        ],
      },
    });
    if (dup) {
      return NextResponse.json(
        { error: "NIS atau NISN sudah digunakan oleh siswa lain." },
        { status: 409 }
      );
    }
  }

  const nextKelasId =
    parsed.data.kelasId === undefined ? undefined : parsed.data.kelasId?.trim() || null;
  if (nextKelasId && nextKelasId !== existing.kelasId) {
    const kelasTarget = await prisma.kelas.findUnique({
      where: { id: nextKelasId },
      select: { id: true, jenjang: true },
    });
    if (!kelasTarget) {
      return NextResponse.json(
        { error: "Kelas yang dipilih tidak ditemukan." },
        { status: 400 }
      );
    }
    if (!(await isValidJenjangKode(kelasTarget.jenjang))) {
      return NextResponse.json(
        { error: "Kelas yang dipilih berasal dari jenjang yang sedang nonaktif di Master Data Jenjang." },
        { status: 400 }
      );
    }
  }

  const updated = await prisma.siswa.update({
    where: { id },
    data: {
      nis: parsed.data.nis,
      nisn: parsed.data.nisn,
      nama: parsed.data.nama,
      jenisKelamin: parsed.data.jenisKelamin,
      tempatLahir: parsed.data.tempatLahir,
      tanggalLahir: parsed.data.tanggalLahir ? new Date(parsed.data.tanggalLahir) : undefined,
      alamat: parsed.data.alamat,
      namaAyah: parsed.data.namaAyah,
      namaIbu: parsed.data.namaIbu,
      kelasId: nextKelasId,
    },
    include: {
      kelas: { select: { id: true, nama: true, jenjang: true } },
    },
  });

  await writeAuditLog({
    userId: auth.user.id,
    aksi: "UPDATE",
    entitas: "Siswa",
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

  const { id } = await context.params;
  const existing = await prisma.siswa.findUnique({
    where: { id },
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
          relasiWali: true,
        },
      },
    },
  });

  if (!existing) {
    return NextResponse.json({ error: "Siswa tidak ditemukan." }, { status: 404 });
  }

  const count = existing._count;
  const hasAcademicRecords =
    count.absensi > 0 ||
    count.nilaiFormatif > 0 ||
    count.nilaiSumatif > 0 ||
    count.nilaiSTS > 0 ||
    count.nilaiSAS > 0 ||
    count.setoranSaliha > 0 ||
    count.ujianSaliha > 0 ||
    count.pembelajaranTakhossus > 0 ||
    count.ujianTakhossus > 0;

  const hasFinancialRecords = count.tabungan > 0 || count.pembayaran > 0;

  if (hasAcademicRecords || hasFinancialRecords) {
    const reasons: string[] = [];
    if (hasAcademicRecords) reasons.push("riwayat akademik (nilai/absensi/tahfiz)");
    if (hasFinancialRecords) reasons.push("riwayat keuangan (tabungan/pembayaran)");
    return NextResponse.json(
      {
        error: `Siswa "${existing.nama}" tidak dapat dihapus karena masih memiliki ${reasons.join(" dan ")}. Data dilindungi demi integritas catatan sekolah.`,
      },
      { status: 409 }
    );
  }

  if (count.relasiWali > 0) {
    await prisma.relasiWaliSiswa.deleteMany({ where: { siswaId: id } });
  }
  await prisma.notifikasi.deleteMany({ where: { siswaId: id } });

  await prisma.siswa.delete({ where: { id } });

  await writeAuditLog({
    userId: auth.user.id,
    aksi: "DELETE",
    entitas: "Siswa",
    entitasId: id,
    nilaiSebelum: existing,
    nilaiSesudah: null,
  });

  return NextResponse.json({ success: true, message: `Siswa "${existing.nama}" berhasil dihapus.` });
}
