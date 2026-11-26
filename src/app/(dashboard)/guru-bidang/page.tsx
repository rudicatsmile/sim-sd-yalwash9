import { requirePageRole } from "@/lib/rbac/guard";
import { prisma } from "@/lib/db/prisma";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function GuruBidangPage() {
  const user = await requirePageRole(["GURU_BIDANG"]);
  const jadwal = await prisma.jadwalMapel.findMany({
    where: { guruId: user.id },
    include: { mapel: true, kelas: true },
    orderBy: [{ hari: "asc" }, { jamMulai: "asc" }],
  });

  return (
    <DashboardShell user={user}>
      <h1 className="text-2xl font-bold text-slate-900">Dashboard Guru Bidang</h1>
      <Card>
        <CardHeader>
          <CardTitle>Jadwal & Mapel yang Diampu</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {jadwal.length === 0 ? (
            <p className="text-sm text-slate-500">Belum ada jadwal mapel yang ditugaskan.</p>
          ) : (
            jadwal.map((j) => (
              <div
                key={j.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 p-3 text-sm"
              >
                <span className="font-semibold text-slate-900">
                  {j.mapel.nama} - Kelas {j.kelas.nama}
                </span>
                <span className="text-slate-600">
                  {j.hari}, {j.jamMulai} - {j.jamSelesai}
                </span>
              </div>
            ))
          )}
          <p className="text-xs text-slate-500 pt-2">
            Modul tugas/jurnal guru bidang aktif di Fase 2 dan penilaian di Fase 3.
          </p>
        </CardContent>
      </Card>
    </DashboardShell>
  );
}
