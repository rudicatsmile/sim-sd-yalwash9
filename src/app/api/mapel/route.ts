import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireApiAuth } from "@/lib/rbac/guard";
import { mapelSchema } from "@/lib/validators/fase1";
import { isValidJenjangKode } from "@/lib/config/jenjang";

export async function GET(req: NextRequest) {
  const auth = await requireApiAuth(req, ["SUPER_ADMIN", "TU_UMUM", "GURU_KELAS", "GURU_BIDANG"]);
  if ("error" in auth) return auth.error;

  const jenjang = req.nextUrl.searchParams.get("jenjang");
  const list = await prisma.mataPelajaran.findMany({
    where: jenjang ? { jenjang } : undefined,
    include: {
      _count: {
        select: {
          jadwal: true,
          tugas: true,
          jurnal: true,
          nilaiFormatif: true,
          nilaiSumatif: true,
          nilaiSTS: true,
          nilaiSAS: true,
          nilaiMapel: true,
        },
      },
    },
    orderBy: [{ jenjang: "asc" }, { nama: "asc" }],
  });

  return NextResponse.json({ data: list });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiAuth(req, ["TU_UMUM"]);
  if ("error" in auth) return auth.error;

  const body = await req.json().catch(() => null);
  const parsed = mapelSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Data mata pelajaran tidak valid." },
      { status: 400 }
    );
  }

  if (!(await isValidJenjangKode(parsed.data.jenjang))) {
    return NextResponse.json(
      { error: "Jenjang tidak terdaftar atau sedang nonaktif pada Master Data Jenjang." },
      { status: 400 }
    );
  }

  const dup = await prisma.mataPelajaran.findUnique({ where: { kode: parsed.data.kode } });
  if (dup) {
    return NextResponse.json(
      { error: "Kode mata pelajaran sudah digunakan." },
      { status: 409 }
    );
  }

  const created = await prisma.mataPelajaran.create({ data: parsed.data });
  return NextResponse.json({ data: created }, { status: 201 });
}
