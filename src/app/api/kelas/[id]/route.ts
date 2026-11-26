import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireApiAuth } from "@/lib/rbac/guard";
import { kelasSchema } from "@/lib/validators/fase1";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(req, ["TU_UMUM"]);
  if ("error" in auth) return auth.error;

  const { id } = await context.params;
  const body = await req.json().catch(() => null);
  const parsed = kelasSchema.partial().safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Data kelas tidak valid." },
      { status: 400 }
    );
  }

  const existing = await prisma.kelas.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Kelas tidak ditemukan." }, { status: 404 });
  }

  if (parsed.data.waliKelasId) {
    const wali = await prisma.user.findUnique({
      where: { id: parsed.data.waliKelasId },
      select: { peran: true, statusAktif: true },
    });
    if (!wali || wali.peran !== "GURU_KELAS" || !wali.statusAktif) {
      return NextResponse.json(
        { error: "Wali kelas harus berupa akun Guru Kelas yang aktif." },
        { status: 400 }
      );
    }
  }

  const updated = await prisma.kelas.update({
    where: { id },
    data: {
      nama: parsed.data.nama,
      jenjang: parsed.data.jenjang,
      tahunAjaranId: parsed.data.tahunAjaranId,
      waliKelasId:
        parsed.data.waliKelasId === undefined ? undefined : parsed.data.waliKelasId || null,
    },
    include: {
      tahunAjaran: { select: { id: true, nama: true, semester: true } },
      waliKelas: { select: { id: true, nama: true } },
    },
  });

  return NextResponse.json({ data: updated });
}
