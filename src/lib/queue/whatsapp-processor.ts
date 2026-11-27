import { prisma } from "@/lib/db/prisma";
import { getWhatsAppAdapter, type WhatsAppAdapter } from "@/lib/whatsapp/adapter";
import { getNotifikasiConfig } from "@/lib/queue/whatsapp-queue";
import { getPublicSystemConfig } from "@/lib/config/system-config";

/**
 * Memproses satu job pengiriman notifikasi WhatsApp secara idempoten dan mencatat
 * messageId, waktu kirim, jumlah percobaan, serta status akhir (TERKIRIM/GAGAL).
 */
export async function processWhatsAppNotification(
  notifikasiId: string,
  adapter: WhatsAppAdapter = getWhatsAppAdapter(),
  attemptNumber?: number
): Promise<{ status: string; messageId?: string | null }> {
  const notif = await prisma.notifikasi.findUnique({ where: { id: notifikasiId } });
  if (!notif) {
    throw new Error(`Notifikasi ${notifikasiId} tidak ditemukan.`);
  }

  if (notif.status === "TERKIRIM") {
    return { status: notif.status, messageId: notif.messageId };
  }

  if (!notif.persetujuanSnapshot || !notif.nomorTujuan || notif.nomorTujuan === "-") {
    await prisma.notifikasi.update({
      where: { id: notifikasiId },
      data: {
        status: "DIABAIKAN_TANPA_IZIN",
        lastError: "Pengiriman dibatalkan karena tidak ada persetujuan penerima.",
      },
    });
    return { status: "DIABAIKAN_TANPA_IZIN", messageId: null };
  }

  const cfg = await getNotifikasiConfig();
  const sysConfig = await getPublicSystemConfig();
  const nextAttempt = attemptNumber ?? notif.jumlahPercobaan + 1;
  const payload = notif.payloadJson as {
    templateName?: string;
    parameters?: string[];
    fallbackText?: string;
  };

  const result = await adapter.sendMessage({
    to: notif.nomorTujuan,
    templateName: payload.templateName || cfg.waTemplateName,
    parameters: payload.parameters || [],
    fallbackText: payload.fallbackText || `Informasi tugas sekolah ${sysConfig.namaSekolah}.`,
  });

  if (result.success) {
    const updated = await prisma.notifikasi.update({
      where: { id: notifikasiId },
      data: {
        status: "TERKIRIM",
        messageId: result.messageId ?? null,
        jumlahPercobaan: nextAttempt,
        lastError: null,
        dikirimPada: new Date(),
      },
    });
    return { status: updated.status, messageId: updated.messageId };
  }

  const reachedMax = nextAttempt >= cfg.maxRetries;
  await prisma.notifikasi.update({
    where: { id: notifikasiId },
    data: {
      status: reachedMax ? "GAGAL" : "MENUNGGU",
      jumlahPercobaan: nextAttempt,
      lastError: result.error || "Gagal mengirim pesan WhatsApp.",
    },
  });

  throw new Error(result.error || "Gagal mengirim pesan WhatsApp.");
}
