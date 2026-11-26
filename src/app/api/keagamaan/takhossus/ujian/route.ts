import { NextResponse, type NextRequest } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { requireApiAuth } from "@/lib/rbac/guard";
import { ujianTakhossusSchema } from "@/lib/validators/fase4";
import { evaluateTakhossusExam, getKriteriaTahfiz } from "@/lib/calculators/tahfiz";

export async function GET(req: NextRequest) {
  const auth = await requireApiAuth(req, ["TIM_KEAGAMAAN", "SUPER_ADMIN"]);
  if ("error" in auth) return auth.error;

  const siswaId = req.nextUrl.searchParams.get("siswaId");
  const list = await prisma.ujianTakhossus.findMany({
    where: siswaId ? { siswaId } : undefined,
    include: {
      siswa: { select: { id: true, nis: true, nama: true, kelas: { select: { nama: true } } } },
    },
    orderBy: [{ tanggal: "desc" }, { createdAt: "desc" }],
  });

  return NextResponse.json({
    data: list.map((u) => ({
      ...u,
      hafalanSurat: Number(u.hafalanSurat),
      hafalanDoa: Number(u.hafalanDoa),
      materiTakhossus: Number(u.materiTakhossus),
      nilaiTotal: Number(u.nilaiTotal),
    })),
  });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiAuth(req, ["TIM_KEAGAMAAN"]);
  if ("error" in auth) return auth.error;

  const body = await req.json().catch(() => null);
  const parsed = ujianTakhossusSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Data ujian Takhossus tidak valid." },
      { status: 400 }
    );
  }

  const siswa = await prisma.siswa.findUnique({
    where: { id: parsed.data.siswaId },
    select: { id: true },
  });
  if (!siswa) {
    return NextResponse.json({ error: "Santri/siswa tidak ditemukan." }, { status: 404 });
  }

  const kriteria = await getKriteriaTahfiz("TAKHOSSUS");
  const result = evaluateTakhossusExam(
    {
      hafalanSurat: parsed.data.hafalanSurat,
      hafalanDoa: parsed.data.hafalanDoa,
      materiTakhossus: parsed.data.materiTakhossus,
    },
    kriteria
  );

  const created = await prisma.ujianTakhossus.create({
    data: {
      siswaId: parsed.data.siswaId,
      tanggal: new Date(parsed.data.tanggal),
      hafalanSurat: parsed.data.hafalanSurat,
      hafalanDoa: parsed.data.hafalanDoa,
      materiTakhossus: parsed.data.materiTakhossus,
      nilaiTotal: result.nilaiTotal,
      statusLulus: result.statusLulus,
      pengujiId: auth.user.id,
      kriteriaDipakaiJson: kriteria as unknown as Prisma.InputJsonValue,
    },
    include: {
      siswa: { select: { id: true, nis: true, nama: true } },
    },
  });

  return NextResponse.json(
    {
      data: {
        ...created,
        hafalanSurat: Number(created.hafalanSurat),
        hafalanDoa: Number(created.hafalanDoa),
        materiTakhossus: Number(created.materiTakhossus),
        nilaiTotal: Number(created.nilaiTotal),
      },
    },
    { status: 201 }
  );
}
