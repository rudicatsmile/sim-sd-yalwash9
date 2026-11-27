import { Queue } from "bullmq";
import IORedis from "ioredis";
import { prisma } from "@/lib/db/prisma";
import { normalizeWhatsAppNumber } from "@/lib/whatsapp/adapter";
import { getPublicSystemConfig } from "@/lib/config/system-config";

export const WHATSAPP_QUEUE_NAME = "whatsapp-notifications";

export interface NotifikasiConfigValues {
  triggerTugasBuat: boolean;
  triggerTugasUbah: boolean;
  triggerAbsensi: boolean;
  triggerPembayaran: boolean;
  triggerJurnal: boolean;
  waTemplateName: string;
  maxRetries: number;
}

export async function getNotifikasiConfig(): Promise<NotifikasiConfigValues> {
  const row = await prisma.notifikasiConfig.findFirst();
  if (!row) {
    return {
      triggerTugasBuat: true,
      triggerTugasUbah: true,
      triggerAbsensi: false,
      triggerPembayaran: false,
      triggerJurnal: false,
      waTemplateName: "info_tugas_siswa",
      maxRetries: 3,
    };
  }
  return {
    triggerTugasBuat: row.triggerTugasBuat,
    triggerTugasUbah: row.triggerTugasUbah,
    triggerAbsensi: row.triggerAbsensi,
    triggerPembayaran: row.triggerPembayaran,
    triggerJurnal: row.triggerJurnal,
    waTemplateName: row.waTemplateName,
    maxRetries: row.maxRetries,
  };
}

let sharedQueue: Queue | null = null;

function getWhatsAppQueue(): Queue {
  if (!sharedQueue) {
    const connection = new IORedis(process.env.REDIS_URL || "redis://127.0.0.1:6379", {
      maxRetriesPerRequest: 1,
      connectTimeout: 800,
      enableReadyCheck: false,
      enableOfflineQueue: false,
      lazyConnect: true,
      retryStrategy: () => null,
    });
    connection.on("error", () => {
      // Tangani error koneksi Redis secara senyap agar tidak memblokir penyimpanan tugas
    });
    sharedQueue = new Queue(WHATSAPP_QUEUE_NAME, { connection });
  }
  return sharedQueue;
}

export async function enqueueNotificationJob(
  notifikasiId: string,
  maxRetries: number
): Promise<{ queued: boolean; error?: string }> {
  try {
    const queue = getWhatsAppQueue();
    await queue.add(
      "send-whatsapp",
      { notifikasiId },
      {
        attempts: Math.max(1, maxRetries),
        backoff: { type: "exponential", delay: 30000 },
        removeOnComplete: 200,
        removeOnFail: 200,
      }
    );
    return { queued: true };
  } catch (err) {
    return {
      queued: false,
      error: err instanceof Error ? err.message : "Gagal terhubung ke antrean Redis.",
    };
  }
}

/**
 * Membuat catatan Notifikasi untuk semua wali siswa di kelas tugas (hanya jika tugas sudah tersimpan),
 * lalu mendorong ke antrean BullMQ tanpa memblokir atau membatalkan penyimpanan tugas.
 */
export async function queueTaskNotifications(params: {
  event: "CREATED" | "UPDATED";
  tugasId: string;
  judul: string;
  kelasId: string;
  kelasNama: string;
  mapelNama: string;
  tenggat: Date;
}): Promise<{ createdCount: number; queuedCount: number }> {
  const cfg = await getNotifikasiConfig();
  if (params.event === "CREATED" && !cfg.triggerTugasBuat) {
    return { createdCount: 0, queuedCount: 0 };
  }
  if (params.event === "UPDATED" && !cfg.triggerTugasUbah) {
    return { createdCount: 0, queuedCount: 0 };
  }

  const relasiList = await prisma.relasiWaliSiswa.findMany({
    where: { siswa: { kelasId: params.kelasId, statusAktif: true } },
    include: {
      user: { select: { id: true, nama: true, kontak: true, waConsent: true, statusAktif: true } },
      siswa: { select: { id: true, nama: true } },
    },
  });

  if (relasiList.length === 0) {
    return { createdCount: 0, queuedCount: 0 };
  }

  let createdCount = 0;
  let queuedCount = 0;
  const tenggatLabel = params.tenggat.toLocaleString("id-ID");
  const sysConfig = await getPublicSystemConfig();

  for (const rel of relasiList) {
    if (!rel.user.statusAktif) continue;

    const nomorTujuan = normalizeWhatsAppNumber(rel.user.kontak || "");
    const hasConsent = Boolean(rel.user.waConsent && nomorTujuan);

    const payloadJson = {
      templateName: cfg.waTemplateName,
      parameters: [
        rel.siswa.nama,
        params.mapelNama,
        params.judul,
        tenggatLabel,
      ],
      fallbackText: `[${sysConfig.waPrefix}] ${
        params.event === "CREATED" ? "Tugas Baru" : "Pembaruan Tugas"
      } untuk ${rel.siswa.nama} (${params.kelasNama} - ${params.mapelNama}): ${
        params.judul
      }. Tenggat: ${tenggatLabel}.`,
    };

    const notif = await prisma.notifikasi.create({
      data: {
        tipe: "TUGAS",
        tugasId: params.tugasId,
        siswaId: rel.siswa.id,
        penerimaUserId: rel.user.id,
        nomorTujuan: nomorTujuan || "-",
        persetujuanSnapshot: hasConsent,
        payloadJson,
        status: hasConsent ? "MENUNGGU" : "DIABAIKAN_TANPA_IZIN",
        lastError: hasConsent
          ? null
          : "Penerima belum memberikan persetujuan WhatsApp atau nomor tujuan kosong.",
      },
    });

    createdCount += 1;
    if (hasConsent) {
      const enq = await enqueueNotificationJob(notif.id, cfg.maxRetries);
      if (enq.queued) {
        queuedCount += 1;
      } else {
        await prisma.notifikasi.update({
          where: { id: notif.id },
          data: {
            lastError: `Antrean Redis tidak tersedia: ${enq.error ?? "unknown"}`,
          },
        });
      }
    }
  }

  return { createdCount, queuedCount };
}
