import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireApiAuth } from "@/lib/rbac/guard";
import { mapelSchema } from "@/lib/validators/fase1";
import { isValidJenjangKode } from "@/lib/config/jenjang";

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
  const inUse = await prisma.jadwalMapel.findFirst({ where: { mapelId: id } });
  if (inUse) {
    return NextResponse.json(
      { error: "Mata pelajaran tidak dapat dihapus karena masih digunakan pada jadwal." },
      { status: 409 }
    );
  }

  await prisma.mataPelajaran.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
