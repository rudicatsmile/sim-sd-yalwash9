import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireApiAuth } from "@/lib/rbac/guard";
import { verifyTeacherClassSubjectScope } from "@/lib/rbac/teacher-scope";
import { tugasSchema } from "@/lib/validators/fase2";
import { getFileStorage } from "@/lib/storage/storage";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(req, ["GURU_KELAS", "GURU_BIDANG"]);
  if ("error" in auth) return auth.error;

  const { id } = await context.params;
  const existing = await prisma.tugas.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Tugas tidak ditemukan." }, { status: 404 });
  }

  if (existing.pembuatId !== auth.user.id) {
    return NextResponse.json(
      { error: "Anda hanya dapat mengubah tugas yang Anda buat sendiri." },
      { status: 403 }
    );
  }

  const scope = await verifyTeacherClassSubjectScope({
    user: auth.user,
    kelasId: existing.kelasId,
    mapelId: existing.mapelId,
  });
  if (!scope.allowed) {
    return NextResponse.json({ error: scope.reason }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  const parsed = tugasSchema.partial().safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Data pembaruan tugas tidak valid." },
      { status: 400 }
    );
  }

  const updated = await prisma.tugas.update({
    where: { id },
    data: {
      judul: parsed.data.judul,
      instruksi: parsed.data.instruksi,
      tenggat: parsed.data.tenggat ? new Date(parsed.data.tenggat) : undefined,
    },
  });

  return NextResponse.json({ data: updated });
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(req, ["GURU_KELAS", "GURU_BIDANG"]);
  if ("error" in auth) return auth.error;

  const { id } = await context.params;
  const existing = await prisma.tugas.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Tugas tidak ditemukan." }, { status: 404 });
  }

  if (existing.pembuatId !== auth.user.id) {
    return NextResponse.json(
      { error: "Anda hanya dapat menghapus tugas yang Anda buat sendiri." },
      { status: 403 }
    );
  }

  if (existing.mediaKey) {
    await getFileStorage().delete(existing.mediaKey);
  }
  await prisma.tugas.delete({ where: { id } });

  return NextResponse.json({ ok: true });
}
