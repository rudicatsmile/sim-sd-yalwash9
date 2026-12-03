import { requirePageRole } from "@/lib/rbac/guard";
import { prisma } from "@/lib/db/prisma";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { TabunganTuManager } from "@/components/tu/TabunganTuManager";

export default async function TuKeuanganTabunganPage() {
  const user = await requirePageRole(["TU_KEUANGAN", "SUPER_ADMIN"]);

  const [records, audits] = await Promise.all([
    prisma.tabungan.findMany({
      include: {
        siswa: { select: { id: true, nis: true, nama: true, kelas: { select: { nama: true } } } },
        dicatatOleh: { select: { nama: true } },
        divalidasiOleh: { select: { nama: true } },
      },
      orderBy: [{ tanggal: "desc" }, { createdAt: "desc" }],
    }),
    prisma.auditLog.findMany({
      where: { entitas: "Tabungan" },
      include: { user: { select: { nama: true } } },
      orderBy: [{ waktu: "desc" }],
      take: 30,
    }),
  ]);

  return (
    <DashboardShell user={user}>
      <div className="space-y-1">
        <h1 className="text-2xl font-bold text-slate-900">Edit & Validasi Tabungan Siswa</h1>
        <p className="text-sm text-slate-600">
          Koreksi nominal dan ceklis kesesuaian tabungan. Setiap perubahan otomatis masuk AuditLog.
        </p>
      </div>
      <TabunganTuManager
        initialRecords={records.map((r) => ({
          id: r.id,
          tanggal: r.tanggal.toISOString().slice(0, 10),
          nominal: Number(r.nominal),
          ceklisKesesuaian: r.ceklisKesesuaian,
          catatan: r.catatan,
          siswa: r.siswa,
          dicatatOleh: r.dicatatOleh,
          divalidasiOleh: r.divalidasiOleh,
        }))}
        initialAudits={audits.map((a) => ({
          id: a.id,
          aksi: a.aksi,
          entitasId: a.entitasId,
          nilaiSebelum: a.nilaiSebelum,
          nilaiSesudah: a.nilaiSesudah,
          waktu: a.waktu.toISOString(),
          user: a.user,
        }))}
        readOnly={user.peran === "SUPER_ADMIN"}
      />
    </DashboardShell>
  );
}
