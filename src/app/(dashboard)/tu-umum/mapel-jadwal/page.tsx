import { requirePageRole } from "@/lib/rbac/guard";
import { prisma } from "@/lib/db/prisma";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { MapelJadwalManager } from "@/components/tu/MapelJadwalManager";
import { getJenjangList } from "@/lib/config/jenjang";

export default async function TuMapelJadwalPage() {
  const user = await requirePageRole(["TU_UMUM", "SUPER_ADMIN"]);

  const [tahunList, kelasList, mapelList, jadwalList, guruList, jenjangList] = await Promise.all([
    prisma.tahunAjaran.findMany({ orderBy: [{ isAktif: "desc" }, { nama: "desc" }] }),
    prisma.kelas.findMany({
      include: {
        waliKelas: { select: { id: true, nama: true } },
        _count: { select: { siswa: true } },
      },
      orderBy: [{ jenjang: "asc" }, { nama: "asc" }],
    }),
    prisma.mataPelajaran.findMany({
      include: {
        _count: {
          select: {
            jadwal: true,
            tugas: true,
            jurnal: true,
            nilaiFormatif: true,
            nilaiSumatif: true,
            nilaiSTS: true,
            nilaiSAS: true,
            nilaiMapel: true,
          },
        },
      },
      orderBy: [{ jenjang: "asc" }, { nama: "asc" }],
    }),
    prisma.jadwalMapel.findMany({
      include: {
        mapel: { select: { id: true, kode: true, nama: true } },
        kelas: { select: { id: true, nama: true } },
        guru: { select: { id: true, nama: true } },
      },
      orderBy: [{ hari: "asc" }, { jamMulai: "asc" }],
    }),
    prisma.user.findMany({
      where: { peran: { in: ["GURU_KELAS", "GURU_BIDANG", "TIM_KEAGAMAAN"] }, statusAktif: true },
      select: { id: true, nama: true, peran: true },
      orderBy: [{ nama: "asc" }],
    }),
    getJenjangList(),
  ]);

  return (
    <DashboardShell user={user}>
      <div className="space-y-1">
        <h1 className="text-2xl font-bold text-slate-900">Kelas, Mata Pelajaran & Jadwal</h1>
        <p className="text-sm text-slate-600">
          Kelola kelas, wali kelas, mata pelajaran, dan jadwal mengajar dengan validasi anti-bentrok.
        </p>
      </div>
      <MapelJadwalManager
        initialTahun={tahunList}
        initialKelas={kelasList}
        initialMapel={mapelList}
        initialJadwal={jadwalList}
        guruList={guruList}
        initialJenjang={jenjangList}
        readOnly={user.peran === "SUPER_ADMIN"}
      />
    </DashboardShell>
  );
}
