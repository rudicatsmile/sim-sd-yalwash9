import { NextResponse, type NextRequest } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { requireApiAuth } from "@/lib/rbac/guard";
import { kelasSchema } from "@/lib/validators/fase1";
import { isValidJenjangKode } from "@/lib/config/jenjang";
import { formatDeleteBlockingReasons } from "@/lib/validators/delete-guards";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(req, ["TU_UMUM"]);
  if ("error" in auth) return auth.error;

  const { id } = await context.params;
  const body = await req.json().catch(() => null);
  const parsed = kelasSchema.partial().safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Data kelas tidak valid." },
      { status: 400 }
    );
  }

  const existing = await prisma.kelas.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Kelas tidak ditemukan." }, { status: 404 });
  }

  if (parsed.data.jenjang && parsed.data.jenjang !== existing.jenjang) {
    if (!(await isValidJenjangKode(parsed.data.jenjang))) {
      return NextResponse.json(
        { error: "Jenjang tidak terdaftar atau sedang nonaktif pada Master Data Jenjang." },
        { status: 400 }
      );
    }
  }

  if (parsed.data.waliKelasId) {
    const wali = await prisma.user.findUnique({
      where: { id: parsed.data.waliKelasId },
      select: { peran: true, statusAktif: true },
    });
    if (!wali || wali.peran !== "GURU_KELAS" || !wali.statusAktif) {
      return NextResponse.json(
        { error: "Wali kelas harus berupa akun Guru Kelas yang aktif." },
        { status: 400 }
      );
    }
  }

  const updated = await prisma.kelas.update({
    where: { id },
    data: {
      nama: parsed.data.nama,
      jenjang: parsed.data.jenjang,
      tahunAjaranId: parsed.data.tahunAjaranId,
      waliKelasId:
        parsed.data.waliKelasId === undefined ? undefined : parsed.data.waliKelasId || null,
    },
    include: {
      tahunAjaran: { select: { id: true, nama: true, semester: true } },
      waliKelas: { select: { id: true, nama: true } },
      _count: { select: { siswa: true } },
    },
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
  const existing = await prisma.kelas.findUnique({
    where: { id },
    include: {
      _count: {
        select: {
          siswa: true,
          jadwalMapel: true,
          absensi: true,
          tugas: true,
          jurnal: true,
        },
      },
    },
  });
  if (!existing) {
    return NextResponse.json({ error: "Kelas tidak ditemukan." }, { status: 404 });
  }

  const c = existing._count;
  const blockingMessage = formatDeleteBlockingReasons(`Kelas "${existing.nama}"`, [
    { count: c.siswa, label: "siswa terdaftar" },
    { count: c.jadwalMapel, label: "jadwal pelajaran" },
    { count: c.absensi, label: "catatan absensi" },
    { count: c.tugas, label: "tugas siswa" },
    { count: c.jurnal, label: "jurnal mengajar" },
  ]);

  if (blockingMessage) {
    return NextResponse.json({ error: blockingMessage }, { status: 409 });
  }

  try {
    await prisma.kelas.delete({ where: { id } });
    return NextResponse.json({ success: true, message: "Kelas berhasil dihapus." });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2003") {
      return NextResponse.json(
        {
          error: `Kelas "${existing.nama}" tidak dapat dihapus karena masih memiliki data terkait.`,
        },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { error: "Terjadi kesalahan server saat menghapus kelas." },
      { status: 500 }
    );
  }
}
