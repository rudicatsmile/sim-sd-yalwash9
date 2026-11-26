import { NextResponse, type NextRequest } from "next/server";
import type { Peran } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { requireApiAuth } from "@/lib/rbac/guard";
import { createUserSchema } from "@/lib/validators/fase1";
import { hashPassword } from "@/lib/auth/password";
import { writeAuditLog } from "@/lib/audit/audit";

export async function GET(req: NextRequest) {
  const auth = await requireApiAuth(req, ["TU_UMUM", "SUPER_ADMIN"]);
  if ("error" in auth) return auth.error;

  const peranParam = req.nextUrl.searchParams.get("peran") as Peran | null;
  const users = await prisma.user.findMany({
    where: peranParam ? { peran: peranParam } : undefined,
    select: {
      id: true,
      username: true,
      nama: true,
      kontak: true,
      peran: true,
      statusAktif: true,
      waConsent: true,
      waConsentAt: true,
      createdAt: true,
    },
    orderBy: [{ peran: "asc" }, { nama: "asc" }],
  });

  return NextResponse.json({ data: users });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiAuth(req, ["TU_UMUM", "SUPER_ADMIN"]);
  if ("error" in auth) return auth.error;

  const body = await req.json().catch(() => null);
  const parsed = createUserSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Data akun tidak valid.", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  // Pencegahan eskalasi hak akses: TU Umum tidak boleh membuat akun SUPER_ADMIN
  if (auth.user.peran === "TU_UMUM" && parsed.data.peran === "SUPER_ADMIN") {
    return NextResponse.json(
      { error: "Hanya Super Admin yang berwenang membuat akun Super Admin." },
      { status: 403 }
    );
  }

  const existing = await prisma.user.findUnique({
    where: { username: parsed.data.username },
    select: { id: true },
  });
  if (existing) {
    return NextResponse.json(
      { error: "Username sudah digunakan oleh akun lain." },
      { status: 409 }
    );
  }

  const passwordHash = await hashPassword(parsed.data.password);
  const created = await prisma.user.create({
    data: {
      username: parsed.data.username,
      nama: parsed.data.nama,
      kontak: parsed.data.kontak || null,
      peran: parsed.data.peran,
      passwordHash,
      waConsent: parsed.data.waConsent,
      waConsentAt: parsed.data.waConsent ? new Date() : null,
    },
    select: {
      id: true,
      username: true,
      nama: true,
      kontak: true,
      peran: true,
      statusAktif: true,
      waConsent: true,
      createdAt: true,
    },
  });

  await writeAuditLog({
    userId: auth.user.id,
    aksi: "CREATE",
    entitas: "User",
    entitasId: created.id,
    nilaiSesudah: created,
  });

  return NextResponse.json({ data: created }, { status: 201 });
}
