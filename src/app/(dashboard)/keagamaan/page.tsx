import { requirePageRole } from "@/lib/rbac/guard";
import { prisma } from "@/lib/db/prisma";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { KeagamaanManager } from "@/components/keagamaan/KeagamaanManager";

export default async function KeagamaanPage() {
  const user = await requirePageRole(["TIM_KEAGAMAAN", "SUPER_ADMIN"]);

  const [siswaList, suratList, setoran, ujianSaliha, pembelajaran, ujianTakhossus] =
    await Promise.all([
      prisma.siswa.findMany({
        where: { statusAktif: true },
        include: { kelas: { select: { nama: true } } },
        orderBy: [{ nama: "asc" }],
      }),
      prisma.referensiSurat.findMany({ orderBy: [{ nomorSurat: "asc" }] }),
      prisma.setoranSaliha.findMany({
        include: { siswa: { select: { nama: true } }, surat: { select: { nomorSurat: true, namaSurat: true } } },
        orderBy: [{ tanggal: "desc" }, { createdAt: "desc" }],
        take: 30,
      }),
      prisma.ujianTahfizSaliha.findMany({
        include: { siswa: { select: { nama: true } } },
        orderBy: [{ tanggal: "desc" }, { createdAt: "desc" }],
        take: 30,
      }),
      prisma.nilaiPembelajaranTakhossus.findMany({
        include: { siswa: { select: { nama: true } } },
        orderBy: [{ tanggal: "desc" }, { createdAt: "desc" }],
        take: 30,
      }),
      prisma.ujianTakhossus.findMany({
        include: { siswa: { select: { nama: true } } },
        orderBy: [{ tanggal: "desc" }, { createdAt: "desc" }],
        take: 30,
      }),
    ]);

  const todayStr = new Date().toISOString().slice(0, 10);

  return (
    <DashboardShell user={user}>
      <div className="space-y-1">
        <h1 className="text-2xl font-bold text-slate-900">Modul Tim Keagamaan / Tahfiz</h1>
        <p className="text-sm text-slate-600">
          Kelola setoran, nilai pembelajaran, dan ujian untuk program Saliha dan Takhossus.
        </p>
      </div>
      <KeagamaanManager
        siswaList={siswaList.map((s) => ({
          id: s.id,
          nis: s.nis,
          nama: s.nama,
          kelasNama: s.kelas?.nama ?? "-",
        }))}
        suratList={suratList}
        defaultUserName={user.nama}
        todayStr={todayStr}
        initialSetoran={setoran.map((x) => ({
          ...x,
          tanggal: x.tanggal.toISOString().slice(0, 10),
        }))}
        initialUjianSaliha={ujianSaliha.map((x) => ({
          ...x,
          tanggal: x.tanggal.toISOString().slice(0, 10),
          tajwid: Number(x.tajwid),
          tahfiz: Number(x.tahfiz),
          fashohah: Number(x.fashohah),
          kelancaran: Number(x.kelancaran),
          nilaiTotal: Number(x.nilaiTotal),
        }))}
        initialPembelajaran={pembelajaran.map((x) => ({
          ...x,
          tanggal: x.tanggal.toISOString().slice(0, 10),
          formatifHarian: Number(x.formatifHarian),
          sumatifHarian: Number(x.sumatifHarian),
          progresBacaan: Number(x.progresBacaan),
          nilaiTotalPembelajaran: Number(x.nilaiTotalPembelajaran),
        }))}
        initialUjianTakhossus={ujianTakhossus.map((x) => ({
          ...x,
          tanggal: x.tanggal.toISOString().slice(0, 10),
          hafalanSurat: Number(x.hafalanSurat),
          hafalanDoa: Number(x.hafalanDoa),
          materiTakhossus: Number(x.materiTakhossus),
          nilaiTotal: Number(x.nilaiTotal),
        }))}
        readOnly={user.peran === "SUPER_ADMIN"}
      />
    </DashboardShell>
  );
}
