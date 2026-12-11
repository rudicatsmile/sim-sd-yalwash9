import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireApiAuth } from "@/lib/rbac/guard";
import { isTimeOverlap, jadwalSchema } from "@/lib/validators/fase1";

export async function GET(req: NextRequest) {
  const auth = await requireApiAuth(req, ["SUPER_ADMIN", "TU_UMUM", "GURU_KELAS", "GURU_BIDANG"]);
  if ("error" in auth) return auth.error;

  const kelasId = req.nextUrl.searchParams.get("kelasId");
  const guruId = req.nextUrl.searchParams.get("guruId");
  const tahunAjaranId = req.nextUrl.searchParams.get("tahunAjaranId");

  const list = await prisma.jadwalMapel.findMany({
    where: {
      ...(kelasId ? { kelasId } : {}),
      ...(tahunAjaranId ? { tahunAjaranId } : {}),
      ...(auth.user.peran === "GURU_BIDANG"
        ? { guruId: auth.user.id }
        : guruId
          ? { guruId }
          : {}),
    },
    include: {
      mapel: { select: { id: true, kode: true, nama: true, jenjang: true } },
      kelas: { select: { id: true, nama: true, jenjang: true } },
      tahunAjaran: { select: { id: true, nama: true, semester: true, isAktif: true } },
      guru: { select: { id: true, nama: true, username: true, peran: true } },
    },
    orderBy: [{ hari: "asc" }, { jamMulai: "asc" }],
  });

  return NextResponse.json({ data: list });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiAuth(req, ["TU_UMUM"]);
  if ("error" in auth) return auth.error;

  const body = await req.json().catch(() => null);
  const parsed = jadwalSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Data jadwal tidak valid.", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const guru = await prisma.user.findUnique({
    where: { id: data.guruId },
    select: { peran: true, statusAktif: true },
  });
  if (
    !guru ||
    !guru.statusAktif ||
    !["GURU_BIDANG", "GURU_KELAS", "TIM_KEAGAMAAN"].includes(guru.peran)
  ) {
    return NextResponse.json(
      { error: "Pengampu jadwal harus merupakan guru atau tim keagamaan yang aktif." },
      { status: 400 }
    );
  }

  const sameDaySchedules = await prisma.jadwalMapel.findMany({
    where: {
      tahunAjaranId: data.tahunAjaranId,
      hari: data.hari,
      OR: [{ kelasId: data.kelasId }, { guruId: data.guruId }],
    },
    include: {
      mapel: { select: { nama: true } },
      kelas: { select: { nama: true } },
    },
  });

  for (const existing of sameDaySchedules) {
    if (isTimeOverlap(data.jamMulai, data.jamSelesai, existing.jamMulai, existing.jamSelesai)) {
      if (existing.kelasId === data.kelasId) {
        return NextResponse.json(
          {
            error: `Jadwal bentrok di kelas ${existing.kelas.nama} (${existing.mapel.nama} ${existing.jamMulai}-${existing.jamSelesai}).`,
          },
          { status: 409 }
        );
      }
      return NextResponse.json(
        {
          error: `Guru sudah terjadwal pada kelas ${existing.kelas.nama} (${existing.jamMulai}-${existing.jamSelesai}).`,
        },
        { status: 409 }
      );
    }
  }

  const created = await prisma.jadwalMapel.create({
    data,
    include: {
      mapel: { select: { id: true, kode: true, nama: true } },
      kelas: { select: { id: true, nama: true } },
      guru: { select: { id: true, nama: true } },
    },
  });

  return NextResponse.json({ data: created }, { status: 201 });
}
