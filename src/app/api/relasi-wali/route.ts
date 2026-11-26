import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireApiAuth } from "@/lib/rbac/guard";
import { relasiWaliSchema } from "@/lib/validators/fase1";
import { writeAuditLog } from "@/lib/audit/audit";

export async function GET(req: NextRequest) {
  const auth = await requireApiAuth(req, ["SUPER_ADMIN", "TU_UMUM"]);
  if ("error" in auth) return auth.error;

  const list = await prisma.relasiWaliSiswa.findMany({
    include: {
      user: { select: { id: true, username: true, nama: true, kontak: true, waConsent: true } },
      siswa: {
        select: {
          id: true,
          nis: true,
          nisn: true,
          nama: true,
          kelas: { select: { nama: true } },
        },
      },
    },
    orderBy: [{ createdAt: "desc" }],
  });

  return NextResponse.json({ data: list });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiAuth(req, ["TU_UMUM"]);
  if ("error" in auth) return auth.error;

  const body = await req.json().catch(() => null);
  const parsed = relasiWaliSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Data relasi wali-siswa tidak valid." },
      { status: 400 }
    );
  }

  const [user, siswa] = await Promise.all([
    prisma.user.findUnique({ where: { id: parsed.data.userId }, select: { id: true, peran: true } }),
    prisma.siswa.findUnique({ where: { id: parsed.data.siswaId }, select: { id: true } }),
  ]);

  if (!user || user.peran !== "ORANG_TUA") {
    return NextResponse.json(
      { error: "Akun wali harus memiliki peran Orang Tua." },
      { status: 400 }
    );
  }

  if (!siswa) {
    return NextResponse.json({ error: "Siswa tidak ditemukan." }, { status: 404 });
  }

  const existing = await prisma.relasiWaliSiswa.findUnique({
    where: {
      userId_siswaId: { userId: parsed.data.userId, siswaId: parsed.data.siswaId },
    },
  });
  if (existing) {
    return NextResponse.json(
      { error: "Relasi antara wali dan siswa ini sudah terdaftar." },
      { status: 409 }
    );
  }

  const created = await prisma.relasiWaliSiswa.create({
    data: parsed.data,
    include: {
      user: { select: { id: true, username: true, nama: true } },
      siswa: { select: { id: true, nis: true, nama: true } },
    },
  });

  await writeAuditLog({
    userId: auth.user.id,
    aksi: "CREATE",
    entitas: "RelasiWaliSiswa",
    entitasId: created.id,
    nilaiSesudah: created,
  });

  return NextResponse.json({ data: created }, { status: 201 });
}
