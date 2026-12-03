import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireApiAuth } from "@/lib/rbac/guard";
import { pembayaranCreateSchema } from "@/lib/validators/fase2";
import { writeAuditLog } from "@/lib/audit/audit";

export async function GET(req: NextRequest) {
  const auth = await requireApiAuth(req, ["TU_KEUANGAN", "SUPER_ADMIN"]);
  if ("error" in auth) return auth.error;

  const siswaId = req.nextUrl.searchParams.get("siswaId");
  const status = req.nextUrl.searchParams.get("status");

  const list = await prisma.pembayaran.findMany({
    where: {
      ...(siswaId ? { siswaId } : {}),
      ...(status
        ? { status: status as "BELUM" | "SEBAGIAN" | "LUNAS" | "TERVALIDASI" }
        : {}),
    },
    include: {
      siswa: {
        select: {
          id: true,
          nis: true,
          nama: true,
          kelas: { select: { id: true, nama: true } },
        },
      },
      tahunAjaran: { select: { id: true, nama: true, semester: true } },
      dicatatOleh: { select: { id: true, nama: true } },
      tervalidasiOleh: { select: { id: true, nama: true } },
    },
    orderBy: [{ createdAt: "desc" }],
  });

  return NextResponse.json({
    data: list.map((p) => ({
      ...p,
      nominal: Number(p.nominal),
      nominalTerbayar: Number(p.nominalTerbayar),
    })),
  });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiAuth(req, ["TU_KEUANGAN"]);
  if ("error" in auth) return auth.error;

  const body = await req.json().catch(() => null);
  const parsed = pembayaranCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Data pembayaran tidak valid." },
      { status: 400 }
    );
  }

  const [siswa, tahun] = await Promise.all([
    prisma.siswa.findUnique({ where: { id: parsed.data.siswaId }, select: { id: true } }),
    prisma.tahunAjaran.findUnique({
      where: { id: parsed.data.tahunAjaranId },
      select: { id: true },
    }),
  ]);
  if (!siswa) {
    return NextResponse.json({ error: "Siswa tidak ditemukan." }, { status: 404 });
  }
  if (!tahun) {
    return NextResponse.json({ error: "Tahun ajaran tidak ditemukan." }, { status: 404 });
  }

  const duplicate = await prisma.pembayaran.findFirst({
    where: {
      siswaId: parsed.data.siswaId,
      tahunAjaranId: parsed.data.tahunAjaranId,
      jenis: parsed.data.jenis,
      periode: parsed.data.periode,
    },
    select: { id: true },
  });
  if (duplicate) {
    return NextResponse.json(
      {
        error: `Pembayaran ${parsed.data.jenis === "SPP" ? "SPP" : "Daftar Ulang"} periode ${parsed.data.periode} untuk siswa tersebut pada tahun ajaran aktif sudah tercatat.`,
      },
      { status: 409 }
    );
  }

  const created = await prisma.pembayaran.create({
    data: {
      siswaId: parsed.data.siswaId,
      tahunAjaranId: parsed.data.tahunAjaranId,
      jenis: parsed.data.jenis,
      periode: parsed.data.periode,
      nominal: parsed.data.nominal,
      nominalTerbayar: parsed.data.nominalTerbayar,
      status: parsed.data.status,
      catatan: parsed.data.catatan || null,
      dicatatOlehId: auth.user.id,
    },
    include: {
      siswa: { select: { id: true, nis: true, nama: true } },
    },
  });

  await writeAuditLog({
    userId: auth.user.id,
    aksi: "CREATE",
    entitas: "Pembayaran",
    entitasId: created.id,
    nilaiSesudah: {
      siswaId: created.siswaId,
      jenis: created.jenis,
      periode: created.periode,
      nominal: Number(created.nominal),
      nominalTerbayar: Number(created.nominalTerbayar),
      status: created.status,
    },
  });

  return NextResponse.json(
    {
      data: {
        ...created,
        nominal: Number(created.nominal),
        nominalTerbayar: Number(created.nominalTerbayar),
      },
    },
    { status: 201 }
  );
}
