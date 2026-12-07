import { NextResponse, type NextRequest } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { requireApiAuth } from "@/lib/rbac/guard";
import { mapelSchema } from "@/lib/validators/fase1";
import { isValidJenjangKode } from "@/lib/config/jenjang";
import { formatDeleteBlockingReasons } from "@/lib/validators/delete-guards";
import { writeAuditLog } from "@/lib/audit/audit";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(req, ["TU_UMUM"]);
  if ("error" in auth) return auth.error;

  const { id } = await context.params;
  const body = await req.json().catch(() => null);
  const parsed = mapelSchema.partial().safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Data mata pelajaran tidak valid." },
      { status: 400 }
    );
  }

  const existing = await prisma.mataPelajaran.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Mata pelajaran tidak ditemukan." }, { status: 404 });
  }

  if (parsed.data.jenjang && parsed.data.jenjang !== existing.jenjang) {
    if (!(await isValidJenjangKode(parsed.data.jenjang))) {
      return NextResponse.json(
        { error: "Jenjang tidak terdaftar atau sedang nonaktif pada Master Data Jenjang." },
        { status: 400 }
      );
    }
  }

  if (parsed.data.kode && parsed.data.kode !== existing.kode) {
    const dupKode = await prisma.mataPelajaran.findUnique({ where: { kode: parsed.data.kode } });
    if (dupKode) {
      return NextResponse.json(
        { error: `Kode mata pelajaran "${parsed.data.kode}" sudah digunakan.` },
        { status: 409 }
      );
    }
  }

  const updated = await prisma.mataPelajaran.update({
    where: { id },
    data: parsed.data,
  });

  return NextResponse.json({ data: updated });
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(req, ["TU_UMUM"]);
  if ("error" in auth) return auth.error;

  const { id } = await context.params;
  const existing = await prisma.mataPelajaran.findUnique({
    where: { id },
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
  });

  if (!existing) {
    return NextResponse.json({ error: "Mata pelajaran tidak ditemukan." }, { status: 404 });
  }

  const c = existing._count;
  const totalNilai =
    c.nilaiFormatif + c.nilaiSumatif + c.nilaiSTS + c.nilaiSAS + c.nilaiMapel;

  const blockingMessage = formatDeleteBlockingReasons(`Mata pelajaran "${existing.nama}"`, [
    { count: c.jadwal, label: "jadwal pelajaran" },
    { count: c.tugas, label: "tugas siswa" },
    { count: c.jurnal, label: "jurnal mengajar" },
    { count: totalNilai, label: "data nilai siswa" },
  ]);

  if (blockingMessage) {
    return NextResponse.json({ error: blockingMessage }, { status: 409 });
  }

  try {
    await prisma.mataPelajaran.delete({ where: { id } });

    await writeAuditLog({
      userId: auth.user.id,
      aksi: "DELETE",
      entitas: "MataPelajaran",
      entitasId: id,
      nilaiSebelum: { kode: existing.kode, nama: existing.nama, jenjang: existing.jenjang },
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError) {
      if (err.code === "P2003") {
        return NextResponse.json(
          {
            error: `Mata pelajaran "${existing.nama}" tidak dapat dihapus karena masih terhubung dengan data akademik terkait.`,
          },
          { status: 409 }
        );
      }
      if (err.code === "P2025") {
        return NextResponse.json(
          { error: "Mata pelajaran sudah dihapus atau tidak ditemukan." },
          { status: 404 }
        );
      }
    }
    return NextResponse.json(
      { error: "Terjadi kesalahan server saat menghapus mata pelajaran." },
      { status: 500 }
    );
  }
}
