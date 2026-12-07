import { requirePageRole } from "@/lib/rbac/guard";
import { prisma } from "@/lib/db/prisma";
import { getTeacherAssignedKelasAndMapel } from "@/lib/rbac/teacher-scope";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { TugasJurnalManager } from "@/components/guru/TugasJurnalManager";

export const dynamic = "force-dynamic";

export default async function GuruBidangTugasJurnalPage() {
  const user = await requirePageRole(["GURU_BIDANG", "SUPER_ADMIN"]);
  const { jadwalList } = await getTeacherAssignedKelasAndMapel(user);

  const pairMap = new Map<
    string,
    { kelasId: string; kelasNama: string; mapelId: string; mapelNama: string }
  >();
  for (const j of jadwalList) {
    pairMap.set(`${j.kelasId}:${j.mapelId}`, {
      kelasId: j.kelasId,
      kelasNama: j.kelas.nama,
      mapelId: j.mapelId,
      mapelNama: j.mapel.nama,
    });
  }
  const allowedPairs = Array.from(pairMap.values());

  const [tugasList, jurnalList] =
    allowedPairs.length === 0
      ? [[], []]
      : await Promise.all([
          prisma.tugas.findMany({
            where: {
              OR: allowedPairs.map((p) => ({ kelasId: p.kelasId, mapelId: p.mapelId })),
            },
            include: {
              kelas: { select: { id: true, nama: true, waliKelasId: true } },
              mapel: { select: { id: true, nama: true } },
              pembuat: { select: { id: true, nama: true } },
            },
            orderBy: [{ createdAt: "desc" }],
          }),
          prisma.jurnal.findMany({
            where: {
              OR: allowedPairs.map((p) => ({ kelasId: p.kelasId, mapelId: p.mapelId })),
            },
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
        <h1 className="text-2xl font-bold text-slate-900">Tugas & Jurnal Guru Bidang</h1>
        <p className="text-sm text-slate-600">
          Terbatas pada kelas dan mata pelajaran yang Anda ampu (FR-GB-02).
        </p>
      </div>
      <TugasJurnalManager
        allowedPairs={allowedPairs}
        initialTugas={tugasList.map((t) => ({ ...t, tenggat: t.tenggat.toISOString() }))}
        initialJurnal={jurnalList.map((j) => ({ ...j, tanggal: j.tanggal.toISOString().slice(0, 10) }))}
        todayStr={todayStr}
        currentUserId={user.id}
        currentUserRole={user.peran}
        readOnly={user.peran === "SUPER_ADMIN"}
      />
    </DashboardShell>
  );
}
