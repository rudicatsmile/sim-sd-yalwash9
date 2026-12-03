import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireApiAuth } from "@/lib/rbac/guard";
import { verifyTeacherClassSubjectScope } from "@/lib/rbac/teacher-scope";
import { tabunganCreateSchema } from "@/lib/validators/fase2";
import { writeAuditLog } from "@/lib/audit/audit";

export async function GET(req: NextRequest) {
  const auth = await requireApiAuth(req, ["GURU_KELAS", "TU_KEUANGAN", "SUPER_ADMIN"]);
  if ("error" in auth) return auth.error;

  const siswaId = req.nextUrl.searchParams.get("siswaId");
  const kelasId = req.nextUrl.searchParams.get("kelasId");

  const list = await prisma.tabungan.findMany({
    where: {
      ...(siswaId ? { siswaId } : {}),
      ...(kelasId ? { siswa: { kelasId } } : {}),
      ...(auth.user.peran === "GURU_KELAS"
        ? { siswa: { kelas: { waliKelasId: auth.user.id } } }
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
      dicatatOleh: { select: { id: true, nama: true } },
      divalidasiOleh: { select: { id: true, nama: true } },
    },
    orderBy: [{ tanggal: "asc" }, { createdAt: "asc" }],
  });

  return NextResponse.json({
    data: list.map((item) => ({
      ...item,
      nominal: Number(item.nominal),
    })),
  });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiAuth(req, ["GURU_KELAS"]);
  if ("error" in auth) return auth.error;

  const body = await req.json().catch(() => null);
  const parsed = tabunganCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Data tabungan tidak valid." },
      { status: 400 }
    );
  }

  const siswa = await prisma.siswa.findUnique({
    where: { id: parsed.data.siswaId },
    select: { id: true, kelasId: true },
  });
  if (!siswa || !siswa.kelasId) {
    return NextResponse.json(
      { error: "Siswa tidak ditemukan atau belum terdaftar pada kelas." },
      { status: 404 }
    );
  }

  const scope = await verifyTeacherClassSubjectScope({
    user: auth.user,
    kelasId: siswa.kelasId,
  });
  if (!scope.allowed) {
    return NextResponse.json({ error: scope.reason }, { status: 403 });
  }

  const created = await prisma.tabungan.create({
    data: {
      siswaId: parsed.data.siswaId,
      tanggal: new Date(parsed.data.tanggal),
      nominal: parsed.data.nominal,
      ceklisKesesuaian: false,
      catatan: parsed.data.catatan ?? null,
      dicatatOlehId: auth.user.id,
    },
    include: {
      siswa: { select: { id: true, nis: true, nama: true } },
    },
  });

  await writeAuditLog({
    userId: auth.user.id,
    aksi: "CREATE",
    entitas: "Tabungan",
    entitasId: created.id,
    nilaiSesudah: {
      siswaId: created.siswaId,
      nominal: Number(created.nominal),
      tanggal: parsed.data.tanggal,
    },
  });

  return NextResponse.json(
    { data: { ...created, nominal: Number(created.nominal) } },
    { status: 201 }
  );
}
