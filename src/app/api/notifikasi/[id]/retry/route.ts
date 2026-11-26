import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireApiAuth } from "@/lib/rbac/guard";
import { enqueueNotificationJob, getNotifikasiConfig } from "@/lib/queue/whatsapp-queue";
import { processWhatsAppNotification } from "@/lib/queue/whatsapp-processor";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(req, ["TU_UMUM", "GURU_KELAS", "GURU_BIDANG", "SUPER_ADMIN"]);
  if ("error" in auth) return auth.error;

  const { id } = await context.params;
  const notif = await prisma.notifikasi.findUnique({
    where: { id },
    include: { tugas: { select: { pembuatId: true } } },
  });

  if (!notif) {
    return NextResponse.json({ error: "Catatan notifikasi tidak ditemukan." }, { status: 404 });
  }

  if (
    auth.user.peran !== "TU_UMUM" &&
    auth.user.peran !== "SUPER_ADMIN" &&
    notif.tugas?.pembuatId !== auth.user.id
  ) {
    return NextResponse.json(
      { error: "Anda tidak berhak mengirim ulang notifikasi ini." },
      { status: 403 }
    );
  }

  if (!notif.persetujuanSnapshot) {
    return NextResponse.json(
      { error: "Tidak dapat mengirim ulang karena penerima belum menyetujui notifikasi WhatsApp." },
      { status: 400 }
    );
  }

  await prisma.notifikasi.update({
    where: { id },
    data: { status: "MENUNGGU", lastError: null },
  });

  const cfg = await getNotifikasiConfig();
  const enq = await enqueueNotificationJob(id, cfg.maxRetries);
  if (enq.queued) {
    return NextResponse.json({ ok: true, mode: "queued", status: "MENUNGGU" });
  }

  // Fallback dev jika Redis worker tidak aktif: proses langsung melalui adaptor
  try {
    const res = await processWhatsAppNotification(id);
    return NextResponse.json({ ok: true, mode: "direct", ...res });
  } catch (err) {
    return NextResponse.json(
      {
        error: err instanceof Error ? err.message : "Pengiriman ulang gagal.",
      },
      { status: 502 }
    );
  }
}
