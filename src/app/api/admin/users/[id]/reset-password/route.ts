import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireApiAuth } from "@/lib/rbac/guard";
import { resetPasswordSchema } from "@/lib/validators/fase1";
import { hashPassword } from "@/lib/auth/password";
import { writeAuditLog } from "@/lib/audit/audit";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(req, ["TU_UMUM", "SUPER_ADMIN"]);
  if ("error" in auth) return auth.error;

  const { id } = await context.params;
  const body = await req.json().catch(() => null);
  const parsed = resetPasswordSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Kata sandi tidak valid." },
      { status: 400 }
    );
  }

  const user = await prisma.user.findUnique({
    where: { id },
    select: { id: true, username: true, peran: true },
  });
  if (!user) {
    return NextResponse.json({ error: "Akun tidak ditemukan." }, { status: 404 });
  }

  if (auth.user.peran === "TU_UMUM" && user.peran === "SUPER_ADMIN") {
    return NextResponse.json(
      { error: "Hanya Super Admin yang berwenang mereset kata sandi akun Super Admin." },
      { status: 403 }
    );
  }

  const passwordHash = await hashPassword(parsed.data.password);
  await prisma.user.update({
    where: { id },
    data: { passwordHash },
  });

  await writeAuditLog({
    userId: auth.user.id,
    aksi: "RESET_PASSWORD",
    entitas: "User",
    entitasId: id,
    nilaiSesudah: { username: user.username, resetAt: new Date().toISOString() },
  });

  return NextResponse.json({ ok: true, message: "Kata sandi berhasil direset." });
}
