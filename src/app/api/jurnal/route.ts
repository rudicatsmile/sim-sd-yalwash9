import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireApiAuth } from "@/lib/rbac/guard";
import { verifyTeacherClassSubjectScope } from "@/lib/rbac/teacher-scope";
import { jurnalSchema } from "@/lib/validators/fase2";

export async function GET(req: NextRequest) {
  const auth = await requireApiAuth(req, ["GURU_KELAS", "GURU_BIDANG", "SUPER_ADMIN"]);
  if ("error" in auth) return auth.error;

  const kelasId = req.nextUrl.searchParams.get("kelasId");
  const mapelId = req.nextUrl.searchParams.get("mapelId");

  let whereClause: Record<string, unknown> = {
    ...(kelasId ? { kelasId } : {}),
    ...(mapelId ? { mapelId } : {}),
  };

  if (auth.user.peran === "GURU_KELAS") {
    whereClause = {
      ...whereClause,
      kelas: { waliKelasId: auth.user.id },
    };
  } else if (auth.user.peran === "GURU_BIDANG") {
    const jadwals = await prisma.jadwalMapel.findMany({
      where: { guruId: auth.user.id },
      select: { kelasId: true, mapelId: true },
    });
    if (jadwals.length === 0) {
      return NextResponse.json({ data: [] });
    }
    whereClause = {
      ...whereClause,
      OR: jadwals.map((j) => ({ kelasId: j.kelasId, mapelId: j.mapelId })),
    };
  }

  const list = await prisma.jurnal.findMany({
    where: whereClause,
    include: {
      kelas: { select: { id: true, nama: true, waliKelasId: true } },
      mapel: { select: { id: true, nama: true } },
      pembuat: { select: { id: true, nama: true } },
    },
    orderBy: [{ tanggal: "desc" }, { createdAt: "desc" }],
  });

  return NextResponse.json({ data: list });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiAuth(req, ["GURU_KELAS", "GURU_BIDANG"]);
  if ("error" in auth) return auth.error;

  const body = await req.json().catch(() => null);
  const parsed = jurnalSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Data jurnal mengajar tidak valid." },
      { status: 400 }
    );
  }

  const scope = await verifyTeacherClassSubjectScope({
    user: auth.user,
    kelasId: parsed.data.kelasId,
    mapelId: parsed.data.mapelId,
  });
  if (!scope.allowed) {
    return NextResponse.json({ error: scope.reason }, { status: 403 });
  }

  const created = await prisma.jurnal.create({
    data: {
      tanggal: new Date(parsed.data.tanggal),
      mapelId: parsed.data.mapelId,
      kelasId: parsed.data.kelasId,
      bab: parsed.data.bab,
      kegiatan: parsed.data.kegiatan,
      kejadianLuarBiasa: parsed.data.kejadianLuarBiasa || null,
      pembuatId: auth.user.id,
      peranPembuat: auth.user.peran,
    },
    include: {
      kelas: { select: { id: true, nama: true } },
      mapel: { select: { id: true, nama: true } },
    },
  });

  return NextResponse.json({ data: created }, { status: 201 });
}
