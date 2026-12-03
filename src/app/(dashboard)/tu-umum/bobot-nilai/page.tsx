import { requirePageRole } from "@/lib/rbac/guard";
import { prisma } from "@/lib/db/prisma";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { BobotNilaiManager } from "@/components/tu/BobotNilaiManager";
import { getJenjangList } from "@/lib/config/jenjang";

export default async function TuBobotNilaiPage() {
  const user = await requirePageRole(["TU_UMUM", "SUPER_ADMIN"]);

  const [tahunList, mapelList, configs, jenjangList] = await Promise.all([
    prisma.tahunAjaran.findMany({ orderBy: [{ isAktif: "desc" }, { nama: "desc" }] }),
    prisma.mataPelajaran.findMany({ orderBy: [{ jenjang: "asc" }, { nama: "asc" }] }),
    prisma.bobotNilaiConfig.findMany({
      include: {
        tahunAjaran: { select: { nama: true, semester: true, nilaiTerkunci: true } },
        mapel: { select: { nama: true, jenjang: true } },
      },
      orderBy: [{ updatedAt: "desc" }],
    }),
    getJenjangList(),
  ]);

  return (
    <DashboardShell user={user}>
      <div className="space-y-1">
        <h1 className="text-2xl font-bold text-slate-900">Konfigurasi Bobot & Kunci Nilai</h1>
        <p className="text-sm text-slate-600">
          Atur bobot penilaian per jenjang atau mapel serta kunci nilai akhir semester.
        </p>
      </div>
      <BobotNilaiManager
        initialTahun={tahunList}
        mapelList={mapelList}
        initialConfigs={configs}
        jenjangList={jenjangList}
      />
    </DashboardShell>
  );
}
