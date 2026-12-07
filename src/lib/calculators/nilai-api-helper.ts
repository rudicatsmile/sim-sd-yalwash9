import { NextResponse } from "next/server";
import type { AuthUser } from "@/lib/rbac/guard";
import { verifyTeacherClassSubjectScope } from "@/lib/rbac/teacher-scope";
import { prisma } from "@/lib/db/prisma";

export async function validateGradingContext(params: {
  user: AuthUser;
  kelasId: string;
  mapelId: string;
  siswaIds: string[];
}): Promise<
  | { tahunAjaranId: string }
  | { error: NextResponse }
> {
  const scope = await verifyTeacherClassSubjectScope({
    user: params.user,
    kelasId: params.kelasId,
    mapelId: params.mapelId,
  });
  if (!scope.allowed) {
    return { error: NextResponse.json({ error: scope.reason }, { status: 403 }) };
  }

  const kelas = await prisma.kelas.findUnique({
    where: { id: params.kelasId },
    include: { tahunAjaran: { select: { id: true, nilaiTerkunci: true } } },
  });
  if (!kelas) {
    return { error: NextResponse.json({ error: "Kelas tidak ditemukan." }, { status: 404 }) };
  }
  if (kelas.tahunAjaran.nilaiTerkunci) {
    return {
      error: NextResponse.json(
        { error: "Nilai pada semester ini sudah dikunci oleh Admin TU dan tidak dapat diubah." },
        { status: 409 }
      ),
    };
  }

  const members = await prisma.siswa.findMany({
    where: { kelasId: params.kelasId },
    select: { id: true },
  });
  const memberSet = new Set(members.map((m) => m.id));
  for (const id of params.siswaIds) {
    if (!memberSet.has(id)) {
      return {
        error: NextResponse.json(
          { error: "Terdapat siswa yang bukan anggota kelas ini." },
          { status: 400 }
        ),
      };
    }
  }

  return { tahunAjaranId: kelas.tahunAjaranId };
}

export async function validateGradeDeleteAccess(params: {
  user: AuthUser;
  siswaId: string;
  mapelId: string;
  tahunAjaranId: string;
}): Promise<{ ok: true } | { error: NextResponse }> {
  const [tahun, siswa] = await Promise.all([
    prisma.tahunAjaran.findUnique({
      where: { id: params.tahunAjaranId },
      select: { nilaiTerkunci: true },
    }),
    prisma.siswa.findUnique({
      where: { id: params.siswaId },
      select: { kelasId: true },
    }),
  ]);

  if (tahun?.nilaiTerkunci) {
    return {
      error: NextResponse.json(
        { error: "Nilai pada semester ini sudah dikunci oleh Admin TU dan tidak dapat dihapus." },
        { status: 409 }
      ),
    };
  }

  if (!siswa?.kelasId) {
    return {
      error: NextResponse.json(
        { error: "Siswa belum terdaftar pada kelas aktif sehingga akses tidak dapat diverifikasi." },
        { status: 403 }
      ),
    };
  }

  const scope = await verifyTeacherClassSubjectScope({
    user: params.user,
    kelasId: siswa.kelasId,
    mapelId: params.mapelId,
  });
  if (!scope.allowed) {
    return { error: NextResponse.json({ error: scope.reason }, { status: 403 }) };
  }

  return { ok: true };
}
