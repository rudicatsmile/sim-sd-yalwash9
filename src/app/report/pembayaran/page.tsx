import { requirePageRole } from "@/lib/rbac/guard";
import { prisma } from "@/lib/db/prisma";
import { PembayaranReportPreview } from "@/components/report/PembayaranReportPreview";

export const dynamic = "force-dynamic";

export default async function ReportPembayaranPage({
  searchParams,
}: {
  searchParams: Promise<{
    mode?: string;
    id?: string;
    jenis?: string;
    status?: string;
    kelas?: string;
    q?: string;
  }>;
}) {
  const user = await requirePageRole(["TU_KEUANGAN", "SUPER_ADMIN"]);
  const params = await searchParams;

  const list = await prisma.pembayaran.findMany({
    include: {
      siswa: {
        select: {
          id: true,
          nis: true,
          nama: true,
          kelas: { select: { nama: true } },
        },
      },
      tahunAjaran: { select: { nama: true, semester: true } },
      dicatatOleh: { select: { nama: true } },
      tervalidasiOleh: { select: { nama: true } },
    },
    orderBy: [{ createdAt: "desc" }],
  });

  const tanggalCetakLabel = new Date().toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <PembayaranReportPreview
      items={list.map((p) => ({
        id: p.id,
        jenis: p.jenis,
        periode: p.periode,
        nominal: Number(p.nominal),
        nominalTerbayar: Number(p.nominalTerbayar),
        status: p.status,
        catatan: p.catatan,
        createdAt: p.createdAt.toISOString(),
        tervalidasiPada: p.tervalidasiPada ? p.tervalidasiPada.toISOString() : null,
        siswa: {
          id: p.siswa.id,
          nis: p.siswa.nis,
          nama: p.siswa.nama,
          kelasNama: p.siswa.kelas?.nama ?? "-",
        },
        tahunAjaranLabel: `${p.tahunAjaran.nama} (${p.tahunAjaran.semester})`,
        dicatatOlehNama: p.dicatatOleh.nama,
        tervalidasiOlehNama: p.tervalidasiOleh?.nama ?? null,
      }))}
      initialMode={params.mode === "kuitansi" ? "kuitansi" : "rekap"}
      initialTxId={params.id?.trim() || ""}
      initialJenis={params.jenis?.trim() || "ALL"}
      initialStatus={params.status?.trim() || "ALL"}
      initialKelas={params.kelas?.trim() || "ALL"}
      initialQuery={params.q?.trim() || ""}
      petugasNama={user.nama}
      tanggalCetakLabel={tanggalCetakLabel}
    />
  );
}
