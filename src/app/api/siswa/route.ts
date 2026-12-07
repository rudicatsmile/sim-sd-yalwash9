import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireApiAuth } from "@/lib/rbac/guard";
import { siswaSchema } from "@/lib/validators/fase1";
import { writeAuditLog } from "@/lib/audit/audit";
import { isValidJenjangKode } from "@/lib/config/jenjang";

export async function GET(req: NextRequest) {
  const auth = await requireApiAuth(req);
  if ("error" in auth) return auth.error;

  const kelasId = req.nextUrl.searchParams.get("kelasId");
  const q = req.nextUrl.searchParams.get("q")?.trim();

  if (auth.user.peran === "ORANG_TUA") {
    const relasi = await prisma.relasiWaliSiswa.findMany({
      where: { userId: auth.user.id },
      include: {
        siswa: {
          include: {
            kelas: { select: { id: true, nama: true, jenjang: true } },
          },
        },
      },
    });
    return NextResponse.json({
      data: relasi.map((r) => ({ ...r.siswa, hubungan: r.hubungan })),
    });
  }

  const list = await prisma.siswa.findMany({
    where: {
      ...(kelasId ? { kelasId } : {}),
      ...(q
        ? {
            OR: [
              { nama: { contains: q } },
              { nis: { contains: q } },
              { nisn: { contains: q } },
            ],
          }
        : {}),
    },
    include: {
      kelas: { select: { id: true, nama: true, jenjang: true } },
      relasiWali: {
        include: {
          user: { select: { id: true, nama: true, username: true, kontak: true, waConsent: true } },
        },
      },
    },
    orderBy: [{ nama: "asc" }],
  });

  return NextResponse.json({ data: list });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiAuth(req, ["TU_UMUM"]);
  if ("error" in auth) return auth.error;

  const body = await req.json().catch(() => null);
  const parsed = siswaSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Data siswa tidak valid.", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const dup = await prisma.siswa.findFirst({
    where: {
      OR: [{ nis: parsed.data.nis }, { nisn: parsed.data.nisn }],
    },
    select: { nis: true, nisn: true },
  });

  if (dup) {
    const field = dup.nis === parsed.data.nis ? "NIS" : "NISN";
    return NextResponse.json(
      { error: `${field} sudah terdaftar pada siswa lain.` },
      { status: 409 }
    );
  }

  const targetKelasId = parsed.data.kelasId?.trim() || null;
  if (targetKelasId) {
    const kelasTarget = await prisma.kelas.findUnique({
      where: { id: targetKelasId },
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

  const created = await prisma.siswa.create({
    data: {
      nis: parsed.data.nis,
      nisn: parsed.data.nisn,
      nama: parsed.data.nama,
      jenisKelamin: parsed.data.jenisKelamin,
      tempatLahir: parsed.data.tempatLahir,
      tanggalLahir: new Date(parsed.data.tanggalLahir),
      alamat: parsed.data.alamat,
      namaAyah: parsed.data.namaAyah,
      namaIbu: parsed.data.namaIbu,
      kelasId: targetKelasId,
    },
    include: {
      kelas: { select: { id: true, nama: true, jenjang: true } },
    },
  });

  await writeAuditLog({
    userId: auth.user.id,
    aksi: "CREATE",
    entitas: "Siswa",
    entitasId: created.id,
    nilaiSesudah: created,
  });

  return NextResponse.json({ data: created }, { status: 201 });
}
