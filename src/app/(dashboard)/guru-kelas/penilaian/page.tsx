import { requirePageRole } from "@/lib/rbac/guard";
import { getTeacherAssignedKelasAndMapel } from "@/lib/rbac/teacher-scope";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { PenilaianManager } from "@/components/guru/PenilaianManager";

export default async function GuruKelasPenilaianPage() {
  const user = await requirePageRole(["GURU_KELAS", "SUPER_ADMIN"]);
  const { kelasList, mapelList } = await getTeacherAssignedKelasAndMapel(user);

  const allowedPairs = kelasList.flatMap((k) =>
    mapelList
      .filter((m) => m.jenjang === k.jenjang)
      .map((m) => ({
        kelasId: k.id,
        kelasNama: k.nama,
        mapelId: m.id,
        mapelNama: m.nama,
        nilaiTerkunci: k.tahunAjaran.nilaiTerkunci,
      }))
  );

  const todayStr = new Date().toISOString().slice(0, 10);

  return (
    <DashboardShell user={user}>
      <div className="space-y-1">
        <h1 className="text-2xl font-bold text-slate-900">Penilaian & Rekap Nilai Mapel</h1>
        <p className="text-sm text-slate-600">
          Input nilai Formatif, Sumatif Harian, STS, dan SAS. Nilai akhir dihitung otomatis sesuai bobot.
        </p>
      </div>
      <PenilaianManager
        allowedPairs={allowedPairs}
        todayStr={todayStr}
        readOnly={user.peran === "SUPER_ADMIN"}
        enableClassReports
      />
    </DashboardShell>
  );
}
