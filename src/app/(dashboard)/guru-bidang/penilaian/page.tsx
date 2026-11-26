import { requirePageRole } from "@/lib/rbac/guard";
import { getTeacherAssignedKelasAndMapel } from "@/lib/rbac/teacher-scope";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { PenilaianManager } from "@/components/guru/PenilaianManager";

export default async function GuruBidangPenilaianPage() {
  const user = await requirePageRole(["GURU_BIDANG", "SUPER_ADMIN"]);
  const { jadwalList } = await getTeacherAssignedKelasAndMapel(user);

  const pairMap = new Map<
    string,
    {
      kelasId: string;
      kelasNama: string;
      mapelId: string;
      mapelNama: string;
      nilaiTerkunci: boolean;
    }
  >();

  for (const j of jadwalList) {
    pairMap.set(`${j.kelasId}:${j.mapelId}`, {
      kelasId: j.kelasId,
      kelasNama: j.kelas.nama,
      mapelId: j.mapelId,
      mapelNama: j.mapel.nama,
      nilaiTerkunci: j.kelas.tahunAjaran.nilaiTerkunci,
    });
  }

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
        allowedPairs={Array.from(pairMap.values())}
        todayStr={todayStr}
        readOnly={user.peran === "SUPER_ADMIN"}
      />
    </DashboardShell>
  );
}
