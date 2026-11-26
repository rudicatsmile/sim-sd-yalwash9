import { requirePageRole } from "@/lib/rbac/guard";
import { prisma } from "@/lib/db/prisma";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { TabunganGuruManager } from "@/components/guru/TabunganGuruManager";
import { Alert } from "@/components/ui/alert";

export default async function GuruKelasTabunganPage() {
  const user = await requirePageRole(["GURU_KELAS", "SUPER_ADMIN"]);
  const isSuperAdmin = user.peran === "SUPER_ADMIN";

  const [siswaList, records] = await Promise.all([
    prisma.siswa.findMany({
      where: isSuperAdmin
        ? { statusAktif: true }
        : { kelas: { waliKelasId: user.id }, statusAktif: true },
      include: { kelas: { select: { nama: true } } },
      orderBy: [{ nama: "asc" }],
    }),
    prisma.tabungan.findMany({
      where: isSuperAdmin ? undefined : { siswa: { kelas: { waliKelasId: user.id } } },
      include: { siswa: { select: { id: true, nis: true, nama: true } } },
      orderBy: [{ tanggal: "asc" }, { createdAt: "asc" }],
    }),
  ]);

  const todayStr = new Date().toISOString().slice(0, 10);

  return (
    <DashboardShell user={user}>
      <div className="space-y-1">
        <h1 className="text-2xl font-bold text-slate-900">Tabungan Siswa</h1>
        <p className="text-sm text-slate-600">
          Input setoran tabungan siswa kelas perwalian Anda. Validasi dan koreksi dilakukan oleh TU Umum.
        </p>
      </div>

      {siswaList.length === 0 ? (
        <Alert variant="warning">Belum ada siswa pada kelas perwalian Anda.</Alert>
      ) : (
        <TabunganGuruManager
          siswaList={siswaList.map((s) => ({
            id: s.id,
            nis: s.nis,
            nama: s.nama,
            kelasNama: s.kelas?.nama ?? "-",
          }))}
          initialRecords={records.map((r) => ({
            id: r.id,
            tanggal: r.tanggal.toISOString().slice(0, 10),
            nominal: Number(r.nominal),
            ceklisKesesuaian: r.ceklisKesesuaian,
            catatan: r.catatan,
            siswa: r.siswa,
          }))}
          todayStr={todayStr}
          readOnly={isSuperAdmin}
        />
      )}
    </DashboardShell>
  );
}
