import { requirePageRole } from "@/lib/rbac/guard";
import { prisma } from "@/lib/db/prisma";
import { getNotifikasiConfig } from "@/lib/queue/whatsapp-queue";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { NotifikasiConfigPanel } from "@/components/tu/NotifikasiConfigPanel";
import { NotifikasiMonitor } from "@/components/notifikasi/NotifikasiMonitor";

export default async function TuNotifikasiPage() {
  const user = await requirePageRole(["TU_UMUM", "SUPER_ADMIN"]);

  const [config, list] = await Promise.all([
    getNotifikasiConfig(),
    prisma.notifikasi.findMany({
      include: {
        tugas: { select: { id: true, judul: true } },
        siswa: { select: { id: true, nama: true } },
        penerimaUser: { select: { id: true, nama: true } },
      },
      orderBy: [{ createdAt: "desc" }],
      take: 100,
    }),
  ]);

  return (
    <DashboardShell user={user}>
      <div className="space-y-1">
        <h1 className="text-2xl font-bold text-slate-900">Notifikasi WhatsApp & Antrean</h1>
        <p className="text-sm text-slate-600">
          Pantau status pengiriman WhatsApp (menunggu, terkirim, gagal), kirim ulang manual, dan atur pemicu.
        </p>
      </div>
      <NotifikasiConfigPanel initialConfig={config} />
      <NotifikasiMonitor
        initialList={list.map((n) => ({
          ...n,
          dikirimPada: n.dikirimPada?.toISOString() ?? null,
          createdAt: n.createdAt.toISOString(),
        }))}
      />
    </DashboardShell>
  );
}
