import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireApiAuth } from "@/lib/rbac/guard";
import { verifyTeacherClassSubjectScope } from "@/lib/rbac/teacher-scope";
import { formatifBulkSchema } from "@/lib/validators/fase3";
import { validateGradingContext } from "@/lib/calculators/nilai-api-helper";
import { recalculateNilaiMapelForStudent } from "@/lib/calculators/nilai";

export async function GET(req: NextRequest) {
  const auth = await requireApiAuth(req, ["GURU_BIDANG", "GURU_KELAS", "SUPER_ADMIN"]);
  if ("error" in auth) return auth.error;

  const kelasId = req.nextUrl.searchParams.get("kelasId");
  const mapelId = req.nextUrl.searchParams.get("mapelId");
  if (!kelasId || !mapelId) {
    return NextResponse.json({ error: "kelasId dan mapelId wajib diisi." }, { status: 400 });
  }

  if (auth.user.peran !== "SUPER_ADMIN") {
    const scope = await verifyTeacherClassSubjectScope({ user: auth.user, kelasId, mapelId });
    if (!scope.allowed) {
      return NextResponse.json({ error: scope.reason }, { status: 403 });
    }
  }

  const kelas = await prisma.kelas.findUnique({
    where: { id: kelasId },
    select: { tahunAjaranId: true },
  });
  if (!kelas) {
    return NextResponse.json({ error: "Kelas tidak ditemukan." }, { status: 404 });
  }

  const [siswaList, records] = await Promise.all([
    prisma.siswa.findMany({
      where: { kelasId, statusAktif: true },
      select: { id: true, nis: true, nama: true },
      orderBy: [{ nama: "asc" }],
    }),
    prisma.nilaiFormatif.findMany({
      where: { mapelId, tahunAjaranId: kelas.tahunAjaranId, siswa: { kelasId } },
      include: { siswa: { select: { id: true, nis: true, nama: true } } },
      orderBy: [{ tanggal: "desc" }, { createdAt: "desc" }],
    }),
  ]);

  return NextResponse.json({
    data: {
      siswaList,
      records: records.map((r) => ({ ...r, nilai: Number(r.nilai) })),
    },
  });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiAuth(req, ["GURU_BIDANG", "GURU_KELAS"]);
  if ("error" in auth) return auth.error;

  const body = await req.json().catch(() => null);
  const parsed = formatifBulkSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Data nilai formatif tidak valid." },
      { status: 400 }
    );
  }

  const ctx = await validateGradingContext({
    user: auth.user,
    kelasId: parsed.data.kelasId,
    mapelId: parsed.data.mapelId,
    siswaIds: parsed.data.items.map((i) => i.siswaId),
  });
  if ("error" in ctx) return ctx.error;

  const targetDate = new Date(parsed.data.tanggal);
  const saved = await prisma.$transaction(async (tx) => {
    const out = [];
    for (const item of parsed.data.items) {
      const created = await tx.nilaiFormatif.create({
        data: {
          siswaId: item.siswaId,
          mapelId: parsed.data.mapelId,
          tahunAjaranId: ctx.tahunAjaranId,
          tanggal: targetDate,
          bab: parsed.data.bab,
          subbab: parsed.data.subbab,
          nilai: item.nilai,
          guruId: auth.user.id,
        },
      });
      await recalculateNilaiMapelForStudent(tx, {
        siswaId: item.siswaId,
        mapelId: parsed.data.mapelId,
        tahunAjaranId: ctx.tahunAjaranId,
      });
      out.push(created);
    }
    return out;
  });

  return NextResponse.json(
    { data: saved.map((s) => ({ ...s, nilai: Number(s.nilai) })) },
    { status: 201 }
  );
}
