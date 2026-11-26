import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireApiAuth } from "@/lib/rbac/guard";
import { verifyTeacherClassSubjectScope } from "@/lib/rbac/teacher-scope";
import { absensiBulkSchema } from "@/lib/validators/fase2";
import { writeAuditLog } from "@/lib/audit/audit";

export async function GET(req: NextRequest) {
  const auth = await requireApiAuth(req, ["GURU_KELAS", "SUPER_ADMIN"]);
  if ("error" in auth) return auth.error;

  const kelasId = req.nextUrl.searchParams.get("kelasId");
  const tanggal = req.nextUrl.searchParams.get("tanggal");

  if (!kelasId) {
    return NextResponse.json({ error: "Parameter kelasId wajib diisi." }, { status: 400 });
  }

  if (auth.user.peran !== "SUPER_ADMIN") {
    const scope = await verifyTeacherClassSubjectScope({ user: auth.user, kelasId });
    if (!scope.allowed) {
      return NextResponse.json({ error: scope.reason }, { status: 403 });
    }
  }

  const [siswaList, records] = await Promise.all([
    prisma.siswa.findMany({
      where: { kelasId, statusAktif: true },
      select: { id: true, nis: true, nama: true, jenisKelamin: true },
      orderBy: [{ nama: "asc" }],
    }),
    prisma.absensi.findMany({
      where: {
        kelasId,
        ...(tanggal ? { tanggal: new Date(tanggal) } : {}),
      },
      include: {
        siswa: { select: { id: true, nis: true, nama: true } },
      },
      orderBy: [{ tanggal: "desc" }],
    }),
  ]);

  const rekap = { HADIR: 0, IZIN: 0, SAKIT: 0, total: records.length };
  for (const r of records) {
    rekap[r.status] += 1;
  }

  return NextResponse.json({ data: { siswaList, records, rekap } });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiAuth(req, ["GURU_KELAS"]);
  if ("error" in auth) return auth.error;

  const body = await req.json().catch(() => null);
  const parsed = absensiBulkSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Data absensi tidak valid." },
      { status: 400 }
    );
  }

  const { kelasId, tanggal, items } = parsed.data;
  const scope = await verifyTeacherClassSubjectScope({ user: auth.user, kelasId });
  if (!scope.allowed) {
    return NextResponse.json({ error: scope.reason }, { status: 403 });
  }

  const kelasSiswa = await prisma.siswa.findMany({
    where: { kelasId },
    select: { id: true },
  });
  const validSiswaIds = new Set(kelasSiswa.map((s) => s.id));
  for (const item of items) {
    if (!validSiswaIds.has(item.siswaId)) {
      return NextResponse.json(
        { error: "Terdapat siswa yang bukan anggota kelas ini." },
        { status: 400 }
      );
    }
  }

  const targetDate = new Date(tanggal);
  const results = await prisma.$transaction(async (tx) => {
    const saved = [];
    for (const item of items) {
      const existing = await tx.absensi.findUnique({
        where: { siswaId_tanggal: { siswaId: item.siswaId, tanggal: targetDate } },
      });

      if (existing) {
        const updated = await tx.absensi.update({
          where: { id: existing.id },
          data: {
            status: item.status,
            catatan: item.catatan ?? null,
            diubahOlehId: auth.user.id,
          },
        });
        if (existing.status !== item.status || existing.catatan !== (item.catatan ?? null)) {
          await tx.auditLog.create({
            data: {
              userId: auth.user.id,
              aksi: "UPDATE",
              entitas: "Absensi",
              entitasId: existing.id,
              nilaiSebelum: { status: existing.status, catatan: existing.catatan },
              nilaiSesudah: { status: updated.status, catatan: updated.catatan },
            },
          });
        }
        saved.push(updated);
      } else {
        const created = await tx.absensi.create({
          data: {
            siswaId: item.siswaId,
            kelasId,
            tanggal: targetDate,
            status: item.status,
            catatan: item.catatan ?? null,
            dicatatOlehId: auth.user.id,
          },
        });
        saved.push(created);
      }
    }
    return saved;
  });

  await writeAuditLog({
    userId: auth.user.id,
    aksi: "UPSERT_BULK",
    entitas: "Absensi",
    entitasId: `${kelasId}:${tanggal}`,
    nilaiSesudah: { count: results.length, tanggal },
  });

  const rekap = { HADIR: 0, IZIN: 0, SAKIT: 0, total: results.length };
  for (const r of results) rekap[r.status] += 1;

  return NextResponse.json({ data: results, rekap }, { status: 200 });
}
