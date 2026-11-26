import { requirePageRole } from "@/lib/rbac/guard";
import { prisma } from "@/lib/db/prisma";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { AbsensiManager } from "@/components/guru/AbsensiManager";
import { Alert } from "@/components/ui/alert";

export default async function GuruKelasAbsensiPage() {
  const user = await requirePageRole(["GURU_KELAS", "SUPER_ADMIN"]);
  const kelasList = await prisma.kelas.findMany({
    where: user.peran === "SUPER_ADMIN" ? undefined : { waliKelasId: user.id },
    select: { id: true, nama: true },
    orderBy: [{ nama: "asc" }],
  });

  const todayStr = new Date().toISOString().slice(0, 10);

  return (
    <DashboardShell user={user}>
      <div className="space-y-1">
        <h1 className="text-2xl font-bold text-slate-900">Absensi Harian Kelas</h1>
        <p className="text-sm text-slate-600">
          Satu status absensi per siswa per tanggal. Perubahan status tercatat dalam jejak audit.
        </p>
      </div>
      {kelasList.length === 0 ? (
        <Alert variant="warning">Anda belum ditugaskan sebagai wali kelas.</Alert>
      ) : (
        <AbsensiManager
          kelasList={kelasList}
          todayStr={todayStr}
          readOnly={user.peran === "SUPER_ADMIN"}
        />
      )}
    </DashboardShell>
  );
}
