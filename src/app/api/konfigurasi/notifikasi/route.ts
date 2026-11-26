import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { requireApiAuth } from "@/lib/rbac/guard";
import { getNotifikasiConfig } from "@/lib/queue/whatsapp-queue";
import { writeAuditLog } from "@/lib/audit/audit";

const notifConfigSchema = z.object({
  triggerTugasBuat: z.boolean(),
  triggerTugasUbah: z.boolean(),
  triggerAbsensi: z.boolean(),
  triggerPembayaran: z.boolean(),
  triggerJurnal: z.boolean(),
  waTemplateName: z.string().trim().min(2, "Nama template wajib diisi.").max(120),
  maxRetries: z.coerce.number().int().min(1).max(10),
});

export async function GET(req: NextRequest) {
  const auth = await requireApiAuth(req, ["TU_UMUM", "SUPER_ADMIN"]);
  if ("error" in auth) return auth.error;

  return NextResponse.json({ data: await getNotifikasiConfig() });
}

export async function PUT(req: NextRequest) {
  const auth = await requireApiAuth(req, ["TU_UMUM", "SUPER_ADMIN"]);
  if ("error" in auth) return auth.error;

  const body = await req.json().catch(() => null);
  const parsed = notifConfigSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Konfigurasi notifikasi tidak valid." },
      { status: 400 }
    );
  }

  const existing = await prisma.notifikasiConfig.findFirst();
  const saved = existing
    ? await prisma.notifikasiConfig.update({
        where: { id: existing.id },
        data: { ...parsed.data, updatedById: auth.user.id },
      })
    : await prisma.notifikasiConfig.create({
        data: { ...parsed.data, updatedById: auth.user.id },
      });

  await writeAuditLog({
    userId: auth.user.id,
    aksi: existing ? "UPDATE" : "CREATE",
    entitas: "NotifikasiConfig",
    entitasId: saved.id,
    nilaiSebelum: existing ?? undefined,
    nilaiSesudah: saved,
  });

  return NextResponse.json({ data: saved });
}
