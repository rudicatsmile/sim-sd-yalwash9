import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireApiAuth } from "@/lib/rbac/guard";
import { verifyTeacherClassSubjectScope } from "@/lib/rbac/teacher-scope";
import { absensiUpdateSchema } from "@/lib/validators/fase2";
import { writeAuditLog } from "@/lib/audit/audit";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(req, ["GURU_KELAS"]);
  if ("error" in auth) return auth.error;

  const { id } = await context.params;
  const existing = await prisma.absensi.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Data absensi tidak ditemukan." }, { status: 404 });
  }

  const scope = await verifyTeacherClassSubjectScope({
    user: auth.user,
    kelasId: existing.kelasId,
  });
  if (!scope.allowed) {
    return NextResponse.json({ error: scope.reason }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  const parsed = absensiUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Data absensi tidak valid." },
      { status: 400 }
    );
  }

  const updated = await prisma.absensi.update({
    where: { id },
    data: {
      status: parsed.data.status,
      catatan: parsed.data.catatan ?? null,
      diubahOlehId: auth.user.id,
    },
  });

  await writeAuditLog({
    userId: auth.user.id,
    aksi: "UPDATE",
    entitas: "Absensi",
    entitasId: id,
    nilaiSebelum: { status: existing.status, catatan: existing.catatan },
    nilaiSesudah: { status: updated.status, catatan: updated.catatan },
  });

  return NextResponse.json({ data: updated });
}
