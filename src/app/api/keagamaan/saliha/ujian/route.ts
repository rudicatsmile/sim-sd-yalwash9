import { NextResponse, type NextRequest } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { requireApiAuth } from "@/lib/rbac/guard";
import { ujianSalihaSchema } from "@/lib/validators/fase4";
import { evaluateSalihaExam, getKriteriaTahfiz } from "@/lib/calculators/tahfiz";

export async function GET(req: NextRequest) {
  const auth = await requireApiAuth(req, ["TIM_KEAGAMAAN", "SUPER_ADMIN"]);
  if ("error" in auth) return auth.error;

  const siswaId = req.nextUrl.searchParams.get("siswaId");
  const list = await prisma.ujianTahfizSaliha.findMany({
    where: siswaId ? { siswaId } : undefined,
    include: {
      siswa: { select: { id: true, nis: true, nama: true, kelas: { select: { nama: true } } } },
    },
    orderBy: [{ tanggal: "desc" }, { createdAt: "desc" }],
  });

  return NextResponse.json({
    data: list.map((u) => ({
      ...u,
      tajwid: Number(u.tajwid),
      tahfiz: Number(u.tahfiz),
      fashohah: Number(u.fashohah),
      kelancaran: Number(u.kelancaran),
      nilaiTotal: Number(u.nilaiTotal),
    })),
  });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiAuth(req, ["TIM_KEAGAMAAN"]);
  if ("error" in auth) return auth.error;

  const body = await req.json().catch(() => null);
  const parsed = ujianSalihaSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Data ujian tahfiz Saliha tidak valid." },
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

  const kriteria = await getKriteriaTahfiz("SALIHA");
  const result = evaluateSalihaExam(
    {
      tajwid: parsed.data.tajwid,
      tahfiz: parsed.data.tahfiz,
      fashohah: parsed.data.fashohah,
      kelancaran: parsed.data.kelancaran,
    },
    kriteria
  );

  const created = await prisma.ujianTahfizSaliha.create({
    data: {
      siswaId: parsed.data.siswaId,
      tanggal: new Date(parsed.data.tanggal),
      juz: parsed.data.juz,
      pengujiId: auth.user.id,
      pengujiNama: parsed.data.pengujiNama,
      tajwid: parsed.data.tajwid,
      tahfiz: parsed.data.tahfiz,
      fashohah: parsed.data.fashohah,
      kelancaran: parsed.data.kelancaran,
      nilaiTotal: result.nilaiTotal,
      statusLulus: result.statusLulus,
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
        tajwid: Number(created.tajwid),
        tahfiz: Number(created.tahfiz),
        fashohah: Number(created.fashohah),
        kelancaran: Number(created.kelancaran),
        nilaiTotal: Number(created.nilaiTotal),
      },
    },
    { status: 201 }
  );
}
