import { requirePageRole } from "@/lib/rbac/guard";
import { prisma } from "@/lib/db/prisma";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function GuruKelasPage() {
  const user = await requirePageRole(["GURU_KELAS"]);
  const kelasAmpuan = await prisma.kelas.findMany({
    where: { waliKelasId: user.id },
    include: { _count: { select: { siswa: true } }, tahunAjaran: true },
  });

  return (
    <DashboardShell user={user}>
      <h1 className="text-2xl font-bold text-slate-900">Dashboard Guru Kelas</h1>
      <Card>
        <CardHeader>
          <CardTitle>Kelas Perwalian Anda</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {kelasAmpuan.length === 0 ? (
            <p className="text-sm text-slate-500">Belum ada kelas yang ditugaskan.</p>
          ) : (
            kelasAmpuan.map((k) => (
              <div
                key={k.id}
                className="flex items-center justify-between rounded-lg border border-slate-200 p-3"
              >
                <div>
                  <p className="font-semibold text-slate-900">
                    Kelas {k.nama} (Jenjang {k.jenjang})
                  </p>
                  <p className="text-xs text-slate-500">
                    {k.tahunAjaran.nama} - {k.tahunAjaran.semester}
                  </p>
                </div>
                <span className="text-sm font-medium text-emerald-700">
                  {k._count.siswa} Siswa
                </span>
              </div>
            ))
          )}
          <p className="text-xs text-slate-500 pt-2">
            Modul absensi, tabungan, tugas, dan jurnal mengajar akan diaktifkan pada Fase 2.
          </p>
        </CardContent>
      </Card>
    </DashboardShell>
  );
}
