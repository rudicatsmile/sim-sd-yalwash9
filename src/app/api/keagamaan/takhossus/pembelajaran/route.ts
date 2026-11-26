import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireApiAuth } from "@/lib/rbac/guard";
import { pembelajaranTakhossusSchema } from "@/lib/validators/fase4";
import { evaluateTakhossusPembelajaran } from "@/lib/calculators/tahfiz";

export async function GET(req: NextRequest) {
  const auth = await requireApiAuth(req, ["TIM_KEAGAMAAN", "SUPER_ADMIN"]);
  if ("error" in auth) return auth.error;

  const siswaId = req.nextUrl.searchParams.get("siswaId");
  const list = await prisma.nilaiPembelajaranTakhossus.findMany({
    where: siswaId ? { siswaId } : undefined,
    include: {
      siswa: { select: { id: true, nis: true, nama: true, kelas: { select: { nama: true } } } },
    },
    orderBy: [{ tanggal: "desc" }, { createdAt: "desc" }],
  });

  return NextResponse.json({
    data: list.map((n) => ({
      ...n,
      formatifHarian: Number(n.formatifHarian),
      sumatifHarian: Number(n.sumatifHarian),
      progresBacaan: Number(n.progresBacaan),
      nilaiTotalPembelajaran: Number(n.nilaiTotalPembelajaran),
    })),
  });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiAuth(req, ["TIM_KEAGAMAAN"]);
  if ("error" in auth) return auth.error;

  const body = await req.json().catch(() => null);
  const parsed = pembelajaranTakhossusSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Data nilai pembelajaran Takhossus tidak valid." },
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

  const total = evaluateTakhossusPembelajaran({
    formatifHarian: parsed.data.formatifHarian,
    sumatifHarian: parsed.data.sumatifHarian,
    progresBacaan: parsed.data.progresBacaan,
  });

  const created = await prisma.nilaiPembelajaranTakhossus.create({
    data: {
      siswaId: parsed.data.siswaId,
      tanggal: new Date(parsed.data.tanggal),
      formatifHarian: parsed.data.formatifHarian,
      sumatifHarian: parsed.data.sumatifHarian,
      progresBacaan: parsed.data.progresBacaan,
      nilaiTotalPembelajaran: total,
      pengajarId: auth.user.id,
    },
    include: {
      siswa: { select: { id: true, nis: true, nama: true } },
    },
  });

  return NextResponse.json(
    {
      data: {
        ...created,
        formatifHarian: Number(created.formatifHarian),
        sumatifHarian: Number(created.sumatifHarian),
        progresBacaan: Number(created.progresBacaan),
        nilaiTotalPembelajaran: Number(created.nilaiTotalPembelajaran),
      },
    },
    { status: 201 }
  );
}
