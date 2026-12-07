import { requirePageRole } from "@/lib/rbac/guard";
import { prisma } from "@/lib/db/prisma";
import { getTeacherAssignedKelasAndMapel } from "@/lib/rbac/teacher-scope";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { TugasJurnalManager } from "@/components/guru/TugasJurnalManager";

export const dynamic = "force-dynamic";

export default async function GuruKelasTugasJurnalPage() {
  const user = await requirePageRole(["GURU_KELAS", "SUPER_ADMIN"]);
  const isSuperAdmin = user.peran === "SUPER_ADMIN";
  const { kelasList, mapelList } = await getTeacherAssignedKelasAndMapel(user);

  const allowedPairs = kelasList.flatMap((k) =>
    mapelList
      .filter((m) => m.jenjang === k.jenjang)
      .map((m) => ({
        kelasId: k.id,
        kelasNama: k.nama,
        mapelId: m.id,
        mapelNama: m.nama,
      }))
  );

  const [tugasList, jurnalList] = await Promise.all([
    prisma.tugas.findMany({
      where: isSuperAdmin ? undefined : { kelas: { waliKelasId: user.id } },
      include: {
        kelas: { select: { id: true, nama: true, waliKelasId: true } },
        mapel: { select: { id: true, nama: true } },
        pembuat: { select: { id: true, nama: true } },
      },
      orderBy: [{ createdAt: "desc" }],
    }),
    prisma.jurnal.findMany({
      where: isSuperAdmin ? undefined : { kelas: { waliKelasId: user.id } },
      include: {
        kelas: { select: { id: true, nama: true, waliKelasId: true } },
        mapel: { select: { id: true, nama: true } },
        pembuat: { select: { id: true, nama: true } },
      },
      orderBy: [{ tanggal: "desc" }, { createdAt: "desc" }],
    }),
  ]);

  const todayStr = new Date().toISOString().slice(0, 10);

  return (
    <DashboardShell user={user}>
      <div className="space-y-1">
        <h1 className="text-2xl font-bold text-slate-900">Tugas & Jurnal Mengajar</h1>
        <p className="text-sm text-slate-600">Kelola tugas kelas (beserta lampiran) dan jurnal mengajar harian.</p>
      </div>
      <TugasJurnalManager
        allowedPairs={allowedPairs}
        initialTugas={tugasList.map((t) => ({ ...t, tenggat: t.tenggat.toISOString() }))}
        initialJurnal={jurnalList.map((j) => ({ ...j, tanggal: j.tanggal.toISOString().slice(0, 10) }))}
        todayStr={todayStr}
        currentUserId={user.id}
        currentUserRole={user.peran}
        readOnly={isSuperAdmin}
      />
    </DashboardShell>
  );
}
