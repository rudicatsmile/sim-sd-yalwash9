import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireApiAuth } from "@/lib/rbac/guard";
import { updateUserSchema } from "@/lib/validators/fase1";
import { writeAuditLog } from "@/lib/audit/audit";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(req, ["TU_UMUM", "SUPER_ADMIN"]);
  if ("error" in auth) return auth.error;

  const { id } = await context.params;
  const body = await req.json().catch(() => null);
  const parsed = updateUserSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Data pembaruan akun tidak valid." },
      { status: 400 }
    );
  }

  const existing = await prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      username: true,
      nama: true,
      kontak: true,
      peran: true,
      statusAktif: true,
      waConsent: true,
    },
  });

  if (!existing) {
    return NextResponse.json({ error: "Akun tidak ditemukan." }, { status: 404 });
  }

  // Pencegahan eskalasi hak akses: TU Umum tidak boleh menyentuh akun SUPER_ADMIN atau mengangkat peran menjadi SUPER_ADMIN
  if (
    auth.user.peran === "TU_UMUM" &&
    (existing.peran === "SUPER_ADMIN" || parsed.data.peran === "SUPER_ADMIN")
  ) {
    return NextResponse.json(
      { error: "Hanya Super Admin yang berwenang mengelola akun Super Admin." },
      { status: 403 }
    );
  }

  if (id === auth.user.id && parsed.data.statusAktif === false) {
    return NextResponse.json(
      { error: "Anda tidak dapat menonaktifkan akun yang sedang dipakai." },
      { status: 400 }
    );
  }

  const updated = await prisma.user.update({
    where: { id },
    data: {
      nama: parsed.data.nama,
      kontak: parsed.data.kontak === undefined ? undefined : parsed.data.kontak || null,
      peran: parsed.data.peran,
      statusAktif: parsed.data.statusAktif,
      waConsent: parsed.data.waConsent,
      waConsentAt:
        parsed.data.waConsent === true
          ? new Date()
          : parsed.data.waConsent === false
            ? null
            : undefined,
    },
    select: {
      id: true,
      username: true,
      nama: true,
      kontak: true,
      peran: true,
      statusAktif: true,
      waConsent: true,
    },
  });

  await writeAuditLog({
    userId: auth.user.id,
    aksi: "UPDATE",
    entitas: "User",
    entitasId: id,
    nilaiSebelum: existing,
    nilaiSesudah: updated,
  });

  return NextResponse.json({ data: updated });
}
