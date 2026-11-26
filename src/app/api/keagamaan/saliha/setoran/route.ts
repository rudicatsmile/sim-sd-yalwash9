import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireApiAuth } from "@/lib/rbac/guard";
import { setoranSalihaSchema } from "@/lib/validators/fase4";

export async function GET(req: NextRequest) {
  const auth = await requireApiAuth(req, ["TIM_KEAGAMAAN", "SUPER_ADMIN"]);
  if ("error" in auth) return auth.error;

  const siswaId = req.nextUrl.searchParams.get("siswaId");
  const list = await prisma.setoranSaliha.findMany({
    where: siswaId ? { siswaId } : undefined,
    include: {
      siswa: { select: { id: true, nis: true, nama: true, kelas: { select: { nama: true } } } },
      surat: true,
    },
    orderBy: [{ tanggal: "desc" }, { createdAt: "desc" }],
  });

  return NextResponse.json({ data: list });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiAuth(req, ["TIM_KEAGAMAAN"]);
  if ("error" in auth) return auth.error;

  const body = await req.json().catch(() => null);
  const parsed = setoranSalihaSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Data setoran tidak valid." },
      { status: 400 }
    );
  }

  const [siswa, surat] = await Promise.all([
    prisma.siswa.findUnique({ where: { id: parsed.data.siswaId }, select: { id: true } }),
    prisma.referensiSurat.findUnique({ where: { id: parsed.data.suratId } }),
  ]);

  if (!siswa) {
    return NextResponse.json({ error: "Santri/siswa tidak ditemukan." }, { status: 404 });
  }
  if (!surat) {
    return NextResponse.json({ error: "Referensi surat tidak ditemukan." }, { status: 404 });
  }
  if (parsed.data.ayatBerhenti > surat.jumlahAyat) {
    return NextResponse.json(
      {
        error: `Ayat berhenti (${parsed.data.ayatBerhenti}) melebihi jumlah ayat surat ${surat.namaSurat} (${surat.jumlahAyat} ayat).`,
      },
      { status: 400 }
    );
  }

  const created = await prisma.setoranSaliha.create({
    data: {
      siswaId: parsed.data.siswaId,
      tanggal: new Date(parsed.data.tanggal),
      juz: parsed.data.juz,
      suratId: parsed.data.suratId,
      ayatMulai: parsed.data.ayatMulai,
      ayatBerhenti: parsed.data.ayatBerhenti,
      musyrifId: auth.user.id,
      musyrifNama: parsed.data.musyrifNama,
      catatan: parsed.data.catatan || null,
    },
    include: {
      siswa: { select: { id: true, nis: true, nama: true } },
      surat: true,
    },
  });

  const totalSetoran = await prisma.setoranSaliha.count({
    where: { siswaId: parsed.data.siswaId },
  });

  return NextResponse.json(
    {
      data: created,
      progresSummary: {
        totalSetoran,
        suratTerakhir: surat.namaSurat,
        ayatTerakhir: parsed.data.ayatBerhenti,
      },
    },
    { status: 201 }
  );
}
