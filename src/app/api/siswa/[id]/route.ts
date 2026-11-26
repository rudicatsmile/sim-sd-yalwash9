import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { checkParentStudentRelation, requireApiAuth } from "@/lib/rbac/guard";
import { siswaSchema } from "@/lib/validators/fase1";
import { writeAuditLog } from "@/lib/audit/audit";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(req);
  if ("error" in auth) return auth.error;

  const { id } = await context.params;
  if (auth.user.peran === "ORANG_TUA") {
    const allowed = await checkParentStudentRelation(auth.user.id, id);
    if (!allowed) {
      return NextResponse.json(
        { error: "Anda tidak memiliki akses ke data siswa ini." },
        { status: 403 }
      );
    }
  }

  const siswa = await prisma.siswa.findUnique({
    where: { id },
    include: {
      kelas: { select: { id: true, nama: true, jenjang: true } },
      relasiWali: {
        include: {
          user: { select: { id: true, nama: true, kontak: true } },
        },
      },
    },
  });

  if (!siswa) {
    return NextResponse.json({ error: "Siswa tidak ditemukan." }, { status: 404 });
  }

  return NextResponse.json({ data: siswa });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(req, ["TU_UMUM"]);
  if ("error" in auth) return auth.error;

  const { id } = await context.params;
  const existing = await prisma.siswa.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Siswa tidak ditemukan." }, { status: 404 });
  }

  const body = await req.json().catch(() => null);
  const parsed = siswaSchema.partial().safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Data pembaruan siswa tidak valid." },
      { status: 400 }
    );
  }

  if (parsed.data.nis || parsed.data.nisn) {
    const dup = await prisma.siswa.findFirst({
      where: {
        id: { not: id },
        OR: [
          ...(parsed.data.nis ? [{ nis: parsed.data.nis }] : []),
          ...(parsed.data.nisn ? [{ nisn: parsed.data.nisn }] : []),
        ],
      },
    });
    if (dup) {
      return NextResponse.json(
        { error: "NIS atau NISN sudah digunakan oleh siswa lain." },
        { status: 409 }
      );
    }
  }

  const updated = await prisma.siswa.update({
    where: { id },
    data: {
      nis: parsed.data.nis,
      nisn: parsed.data.nisn,
      nama: parsed.data.nama,
      jenisKelamin: parsed.data.jenisKelamin,
      tempatLahir: parsed.data.tempatLahir,
      tanggalLahir: parsed.data.tanggalLahir ? new Date(parsed.data.tanggalLahir) : undefined,
      alamat: parsed.data.alamat,
      namaAyah: parsed.data.namaAyah,
      namaIbu: parsed.data.namaIbu,
      kelasId: parsed.data.kelasId === undefined ? undefined : parsed.data.kelasId || null,
    },
    include: {
      kelas: { select: { id: true, nama: true, jenjang: true } },
    },
  });

  await writeAuditLog({
    userId: auth.user.id,
    aksi: "UPDATE",
    entitas: "Siswa",
    entitasId: id,
    nilaiSebelum: existing,
    nilaiSesudah: updated,
  });

  return NextResponse.json({ data: updated });
}
