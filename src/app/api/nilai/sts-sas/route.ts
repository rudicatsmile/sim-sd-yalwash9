import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { requireApiAuth } from "@/lib/rbac/guard";
import { verifyTeacherClassSubjectScope } from "@/lib/rbac/teacher-scope";
import { stsSasBulkSchema } from "@/lib/validators/fase3";
import { validateGradingContext } from "@/lib/calculators/nilai-api-helper";
import { recalculateNilaiMapelForStudent } from "@/lib/calculators/nilai";
import { writeAuditLog } from "@/lib/audit/audit";

const stsSasDeleteSchema = z.object({
  siswaId: z.string().min(1),
  kelasId: z.string().min(1),
  mapelId: z.string().min(1),
  jenis: z.enum(["STS", "SAS"]),
});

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

  const [stsList, sasList] = await Promise.all([
    prisma.nilaiSTS.findMany({
      where: { mapelId, tahunAjaranId: kelas.tahunAjaranId, siswa: { kelasId } },
      select: {
        id: true,
        siswaId: true,
        nilai: true,
        siswa: { select: { id: true, nis: true, nama: true } },
      },
      orderBy: [{ siswa: { nama: "asc" } }],
    }),
    prisma.nilaiSAS.findMany({
      where: { mapelId, tahunAjaranId: kelas.tahunAjaranId, siswa: { kelasId } },
      select: {
        id: true,
        siswaId: true,
        nilai: true,
        siswa: { select: { id: true, nis: true, nama: true } },
      },
      orderBy: [{ siswa: { nama: "asc" } }],
    }),
  ]);

  return NextResponse.json({
    data: {
      sts: stsList.map((x) => ({
        id: x.id,
        siswaId: x.siswaId,
        nilai: Number(x.nilai),
        siswa: x.siswa,
      })),
      sas: sasList.map((x) => ({
        id: x.id,
        siswaId: x.siswaId,
        nilai: Number(x.nilai),
        siswa: x.siswa,
      })),
    },
  });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiAuth(req, ["GURU_BIDANG", "GURU_KELAS"]);
  if ("error" in auth) return auth.error;

  const body = await req.json().catch(() => null);
  const parsed = stsSasBulkSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Data nilai STS/SAS tidak valid." },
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

  const isSTS = parsed.data.jenis === "STS";
  const saved = await prisma.$transaction(async (tx) => {
    const out = [];
    for (const item of parsed.data.items) {
      const key = {
        siswaId: item.siswaId,
        mapelId: parsed.data.mapelId,
        tahunAjaranId: ctx.tahunAjaranId,
      };
      const row = isSTS
        ? await tx.nilaiSTS.upsert({
            where: { siswaId_mapelId_tahunAjaranId: key },
            create: { ...key, nilai: item.nilai, guruId: auth.user.id },
            update: { nilai: item.nilai, guruId: auth.user.id },
          })
        : await tx.nilaiSAS.upsert({
            where: { siswaId_mapelId_tahunAjaranId: key },
            create: { ...key, nilai: item.nilai, guruId: auth.user.id },
            update: { nilai: item.nilai, guruId: auth.user.id },
          });

      await recalculateNilaiMapelForStudent(tx, key);
      out.push(row);
    }
    return out;
  });

  return NextResponse.json(
    { data: saved.map((s) => ({ ...s, nilai: Number(s.nilai) })) },
    { status: 200 }
  );
}

export async function DELETE(req: NextRequest) {
  const auth = await requireApiAuth(req, ["GURU_BIDANG", "GURU_KELAS"]);
  if ("error" in auth) return auth.error;

  const sp = req.nextUrl.searchParams;
  const rawFromQuery = {
    siswaId: sp.get("siswaId") ?? "",
    kelasId: sp.get("kelasId") ?? "",
    mapelId: sp.get("mapelId") ?? "",
    jenis: sp.get("jenis") ?? "",
  };
  const parsed = stsSasDeleteSchema.safeParse(
    rawFromQuery.siswaId ? rawFromQuery : await req.json().catch(() => null)
  );
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Parameter siswaId, kelasId, mapelId, dan jenis (STS/SAS) wajib diisi." },
      { status: 400 }
    );
  }

  const ctx = await validateGradingContext({
    user: auth.user,
    kelasId: parsed.data.kelasId,
    mapelId: parsed.data.mapelId,
    siswaIds: [parsed.data.siswaId],
  });
  if ("error" in ctx) return ctx.error;

  const key = {
    siswaId: parsed.data.siswaId,
    mapelId: parsed.data.mapelId,
    tahunAjaranId: ctx.tahunAjaranId,
  };

  const deletedCount = await prisma.$transaction(async (tx) => {
    const res =
      parsed.data.jenis === "STS"
        ? await tx.nilaiSTS.deleteMany({ where: key })
        : await tx.nilaiSAS.deleteMany({ where: key });

    if (res.count > 0) {
      await recalculateNilaiMapelForStudent(tx, key);
    }
    return res.count;
  });

  if (deletedCount === 0) {
    return NextResponse.json(
      { error: `Catatan nilai ${parsed.data.jenis} siswa tidak ditemukan.` },
      { status: 404 }
    );
  }

  await writeAuditLog({
    userId: auth.user.id,
    aksi: "DELETE",
    entitas: parsed.data.jenis === "STS" ? "NilaiSTS" : "NilaiSAS",
    entitasId: `${key.siswaId}:${key.mapelId}:${key.tahunAjaranId}`,
    nilaiSebelum: key,
  });

  return NextResponse.json({ ok: true });
}
