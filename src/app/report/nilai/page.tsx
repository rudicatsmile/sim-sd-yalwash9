import Link from "next/link";
import { requirePageRole } from "@/lib/rbac/guard";
import { verifyTeacherClassSubjectScope } from "@/lib/rbac/teacher-scope";
import { prisma } from "@/lib/db/prisma";
import { NilaiReportPreview } from "@/components/report/NilaiReportPreview";
import type { NilaiReportMode } from "@/lib/reports/nilai-report";

export const dynamic = "force-dynamic";

export default async function ReportNilaiPage({
  searchParams,
}: {
  searchParams: Promise<{
    mode?: string;
    kelasId?: string;
    mapelId?: string;
    siswaId?: string;
  }>;
}) {
  const user = await requirePageRole([
    "GURU_KELAS",
    "GURU_BIDANG",
    "TU_UMUM",
    "SUPER_ADMIN",
  ]);
  const params = await searchParams;

  const kelasId = params.kelasId?.trim() || "";
  const mapelId = params.mapelId?.trim() || "";
  const siswaId = params.siswaId?.trim() || "";
  const requestedMode: NilaiReportMode =
    params.mode === "leger" || params.mode === "rapor" ? params.mode : "mapel";

  if (!kelasId) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-100 p-6">
        <div className="max-w-md rounded-lg border border-slate-200 bg-white p-6 text-center space-y-3 shadow-xs">
          <h1 className="text-lg font-bold text-slate-900">Parameter Kelas Belum Dipilih</h1>
          <p className="text-sm text-slate-600">
            Silakan buka Preview PDF dari halaman Penilaian &amp; Rekap agar kelas dan mata pelajaran terpilih otomatis.
          </p>
          <Link
            href={user.peran === "GURU_BIDANG" ? "/guru-bidang/penilaian" : "/guru-kelas/penilaian"}
            className="inline-block rounded bg-emerald-700 px-4 py-2 text-xs font-semibold text-white"
          >
            Kembali ke Penilaian
          </Link>
        </div>
      </div>
    );
  }

  // Cek otorisasi akses kelas/mapel berdasarkan peran guru
  if (user.peran === "GURU_KELAS") {
    const scope = await verifyTeacherClassSubjectScope({ user, kelasId });
    if (!scope.allowed) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-slate-100 p-6">
          <div className="max-w-md rounded-lg border border-red-200 bg-white p-6 text-center space-y-3">
            <h1 className="text-lg font-bold text-red-700">Akses Ditolak</h1>
            <p className="text-sm text-slate-600">{scope.reason}</p>
            <Link
              href="/guru-kelas/penilaian"
              className="inline-block rounded bg-slate-800 px-4 py-2 text-xs font-semibold text-white"
            >
              Kembali
            </Link>
          </div>
        </div>
      );
    }
  } else if (user.peran === "GURU_BIDANG") {
    const scope = await verifyTeacherClassSubjectScope({ user, kelasId, mapelId });
    if (!scope.allowed) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-slate-100 p-6">
          <div className="max-w-md rounded-lg border border-red-200 bg-white p-6 text-center space-y-3">
            <h1 className="text-lg font-bold text-red-700">Akses Ditolak</h1>
            <p className="text-sm text-slate-600">{scope.reason}</p>
            <Link
              href="/guru-bidang/penilaian"
              className="inline-block rounded bg-slate-800 px-4 py-2 text-xs font-semibold text-white"
            >
              Kembali
            </Link>
          </div>
        </div>
      );
    }
  }

  const kelas = await prisma.kelas.findUnique({
    where: { id: kelasId },
    include: {
      tahunAjaran: { select: { id: true, nama: true, semester: true } },
      waliKelas: { select: { nama: true } },
    },
  });

  if (!kelas) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-100 p-6">
        <div className="max-w-md rounded-lg border border-slate-200 bg-white p-6 text-center space-y-3">
          <h1 className="text-lg font-bold text-slate-900">Kelas Tidak Ditemukan</h1>
          <Link
            href={user.peran === "GURU_BIDANG" ? "/guru-bidang/penilaian" : "/guru-kelas/penilaian"}
            className="inline-block rounded bg-slate-800 px-4 py-2 text-xs font-semibold text-white"
          >
            Kembali
          </Link>
        </div>
      </div>
    );
  }

  const canSwitchClassReports = user.peran !== "GURU_BIDANG";

  const [siswaList, mapelList] = await Promise.all([
    prisma.siswa.findMany({
      where: { kelasId: kelas.id, statusAktif: true },
      select: { id: true, nis: true, nisn: true, nama: true },
      orderBy: [{ nama: "asc" }],
    }),
    canSwitchClassReports
      ? prisma.mataPelajaran.findMany({
          where: { jenjang: kelas.jenjang },
          select: { id: true, kode: true, nama: true },
          orderBy: [{ nama: "asc" }],
        })
      : prisma.mataPelajaran.findMany({
          where: { id: mapelId },
          select: { id: true, kode: true, nama: true },
        }),
  ]);

  const mapelIds = mapelList.map((m) => m.id);
  const nilaiRows =
    mapelIds.length > 0 && siswaList.length > 0
      ? await prisma.nilaiMapel.findMany({
          where: {
            tahunAjaranId: kelas.tahunAjaranId,
            siswaId: { in: siswaList.map((s) => s.id) },
            mapelId: { in: mapelIds },
          },
          select: {
            siswaId: true,
            mapelId: true,
            rataFormatif: true,
            rataSumatifHarian: true,
            nilaiSTS: true,
            nilaiSAS: true,
            nilaiAkhir: true,
          },
        })
      : [];

  const tanggalCetakLabel = new Date().toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <NilaiReportPreview
      initialMode={requestedMode}
      canSwitchClassReports={canSwitchClassReports}
      kelasInfo={{ id: kelas.id, nama: kelas.nama, jenjang: kelas.jenjang }}
      tahunAjaranLabel={`${kelas.tahunAjaran.nama} (${kelas.tahunAjaran.semester})`}
      waliKelasNama={kelas.waliKelas?.nama ?? null}
      guruPengampuNama={user.nama}
      initialMapelId={mapelId}
      initialSiswaId={siswaId}
      siswaList={siswaList}
      mapelList={mapelList}
      nilaiRows={nilaiRows.map((r) => ({
        siswaId: r.siswaId,
        mapelId: r.mapelId,
        rataFormatif: r.rataFormatif !== null ? Number(r.rataFormatif) : null,
        rataSumatifHarian: r.rataSumatifHarian !== null ? Number(r.rataSumatifHarian) : null,
        nilaiSTS: r.nilaiSTS !== null ? Number(r.nilaiSTS) : null,
        nilaiSAS: r.nilaiSAS !== null ? Number(r.nilaiSAS) : null,
        nilaiAkhir: Number(r.nilaiAkhir),
      }))}
      tanggalCetakLabel={tanggalCetakLabel}
    />
  );
}
