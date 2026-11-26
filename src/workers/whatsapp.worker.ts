import { Worker } from "bullmq";
import IORedis from "ioredis";
import { WHATSAPP_QUEUE_NAME } from "../lib/queue/whatsapp-queue";
import { processWhatsAppNotification } from "../lib/queue/whatsapp-processor";

const redisUrl = process.env.REDIS_URL || "redis://127.0.0.1:6379";
const connection = new IORedis(redisUrl, {
  maxRetriesPerRequest: null,
});

const worker = new Worker<{ notifikasiId: string }>(
  WHATSAPP_QUEUE_NAME,
  async (job) => {
    await processWhatsAppNotification(job.data.notifikasiId, undefined, job.attemptsMade + 1);
  },
  {
    connection,
    concurrency: 5,
  }
);

worker.on("completed", (job) => {
  console.log(`[WA Worker] Job ${job.id} selesai (notifikasiId=${job.data.notifikasiId}).`);
});

worker.on("failed", (job, err) => {
  console.error(
    `[WA Worker] Job ${job?.id} gagal (percobaan ${job?.attemptsMade}): ${err.message}`
  );
});

async function shutdown() {
  await worker.close();
  await connection.quit();
  process.exit(0);
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

console.log(`[WA Worker] Aktif mendengarkan antrean "${WHATSAPP_QUEUE_NAME}" di ${redisUrl}...`);
