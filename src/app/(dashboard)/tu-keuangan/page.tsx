import { requirePageRole } from "@/lib/rbac/guard";
import { prisma } from "@/lib/db/prisma";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { PembayaranManager } from "@/components/tu/PembayaranManager";
import { Alert } from "@/components/ui/alert";

export default async function TuKeuanganPage() {
  const user = await requirePageRole(["TU_KEUANGAN", "SUPER_ADMIN"]);

  const [tahunAktif, siswaList, pembayaranList] = await Promise.all([
    prisma.tahunAjaran.findFirst({ where: { isAktif: true } }),
    prisma.siswa.findMany({
      where: { statusAktif: true },
      include: { kelas: { select: { nama: true } } },
      orderBy: [{ nama: "asc" }],
    }),
    prisma.pembayaran.findMany({
      include: {
        siswa: { select: { id: true, nis: true, nama: true, kelas: { select: { nama: true } } } },
        tervalidasiOleh: { select: { nama: true } },
      },
      orderBy: [{ createdAt: "desc" }],
    }),
  ]);

  return (
    <DashboardShell user={user}>
      <div className="space-y-1">
        <h1 className="text-2xl font-bold text-slate-900">Progres Pembayaran SPP & Daftar Ulang</h1>
        <p className="text-sm text-slate-600">
          Catat dan validasi pembayaran siswa. Hanya pembayaran berstatus TERVALIDASI yang tampil ke Orang Tua.
        </p>
      </div>

      {!tahunAktif ? (
        <Alert variant="warning">Tahun ajaran aktif belum ditetapkan oleh TU Umum.</Alert>
      ) : (
        <PembayaranManager
          siswaList={siswaList.map((s) => ({
            id: s.id,
            nis: s.nis,
            nama: s.nama,
            kelasNama: s.kelas?.nama ?? "-",
          }))}
          tahunAjaranId={tahunAktif.id}
          initialList={pembayaranList.map((p) => ({
            id: p.id,
            jenis: p.jenis,
            periode: p.periode,
            nominal: Number(p.nominal),
            nominalTerbayar: Number(p.nominalTerbayar),
            status: p.status,
            catatan: p.catatan,
            siswa: p.siswa,
            tervalidasiOleh: p.tervalidasiOleh,
          }))}
          readOnly={user.peran === "SUPER_ADMIN"}
        />
      )}
    </DashboardShell>
  );
}
