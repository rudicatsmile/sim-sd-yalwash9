import { requirePageRole } from "@/lib/rbac/guard";
import { prisma } from "@/lib/db/prisma";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { OrangTuaDashboard } from "@/components/orang-tua/OrangTuaDashboard";

export default async function OrangTuaPage() {
  const user = await requirePageRole(["ORANG_TUA", "SUPER_ADMIN"]);

  let anakOptions: Array<{
    id: string;
    nis: string;
    nama: string;
    kelasNama: string;
    hubungan: string;
  }> = [];
  let firstSiswa: {
    id: string;
    nis: string;
    nisn: string;
    nama: string;
    kelasId: string | null;
    kelas: { id: string; nama: string; jenjang: string } | null;
  } | null = null;

  if (user.peran === "SUPER_ADMIN") {
    const allSiswa = await prisma.siswa.findMany({
      where: { statusAktif: true },
      include: { kelas: { select: { id: true, nama: true, jenjang: true } } },
      orderBy: [{ nama: "asc" }],
    });
    anakOptions = allSiswa.map((s) => ({
      id: s.id,
      nis: s.nis,
      nama: s.nama,
      kelasNama: s.kelas?.nama ?? "-",
      hubungan: "PANTAU_ADMIN",
    }));
    firstSiswa = allSiswa[0] ?? null;
  } else {
    const relasiList = await prisma.relasiWaliSiswa.findMany({
      where: { userId: user.id },
      include: {
        siswa: {
          include: { kelas: { select: { id: true, nama: true, jenjang: true } } },
        },
      },
      orderBy: [{ siswa: { nama: "asc" } }],
    });

    anakOptions = relasiList.map((r) => ({
      id: r.siswa.id,
      nis: r.siswa.nis,
      nama: r.siswa.nama,
      kelasNama: r.siswa.kelas?.nama ?? "-",
      hubungan: r.hubungan,
    }));
    firstSiswa = relasiList[0]?.siswa ?? null;
  }

  let initialData = null;
  if (firstSiswa) {
    const siswa = firstSiswa;
    const siswaId = siswa.id;
    const todayIso = new Date().toISOString().slice(0, 10);

    const [
      nilaiMapel,
      setoranSaliha,
      ujianSaliha,
      pembelajaranTakhossus,
      ujianTakhossus,
      tugasKelas,
      jurnalKelas,
      absensiList,
      tabunganList,
      pembayaranTervalidasi,
    ] = await Promise.all([
      prisma.nilaiMapel.findMany({
        where: { siswaId },
        include: {
          mapel: { select: { nama: true } },
          tahunAjaran: { select: { nama: true, semester: true } },
        },
        orderBy: [{ mapel: { nama: "asc" } }],
      }),
      prisma.setoranSaliha.findMany({
        where: { siswaId },
        include: { surat: { select: { namaSurat: true } } },
        orderBy: [{ tanggal: "desc" }],
        take: 20,
      }),
      prisma.ujianTahfizSaliha.findMany({
        where: { siswaId },
        orderBy: [{ tanggal: "desc" }],
        take: 10,
      }),
      prisma.nilaiPembelajaranTakhossus.findMany({
        where: { siswaId },
        orderBy: [{ tanggal: "desc" }],
        take: 10,
      }),
      prisma.ujianTakhossus.findMany({
        where: { siswaId },
        orderBy: [{ tanggal: "desc" }],
        take: 10,
      }),
      siswa.kelasId
        ? prisma.tugas.findMany({
            where: { kelasId: siswa.kelasId },
            include: { mapel: { select: { nama: true } } },
            orderBy: [{ createdAt: "desc" }],
            take: 15,
          })
        : Promise.resolve([]),
      siswa.kelasId
        ? prisma.jurnal.findMany({
            where: { kelasId: siswa.kelasId },
            include: { mapel: { select: { nama: true } } },
            orderBy: [{ tanggal: "desc" }],
            take: 15,
          })
        : Promise.resolve([]),
      prisma.absensi.findMany({
        where: { siswaId },
        orderBy: [{ tanggal: "desc" }],
        take: 30,
      }),
      prisma.tabungan.findMany({
        where: { siswaId },
        orderBy: [{ tanggal: "asc" }, { createdAt: "asc" }],
      }),
      prisma.pembayaran.findMany({
        where: { siswaId, status: "TERVALIDASI" },
        orderBy: [{ tervalidasiPada: "desc" }],
      }),
    ]);

    const absensiRekap = { HADIR: 0, IZIN: 0, SAKIT: 0, total: absensiList.length };
    for (const a of absensiList) absensiRekap[a.status] += 1;

    initialData = {
      anakList: anakOptions,
      siswa: {
        id: siswa.id,
        nis: siswa.nis,
        nisn: siswa.nisn,
        nama: siswa.nama,
        kelasNama: siswa.kelas?.nama ?? "-",
      },
      nilaiMapel: nilaiMapel.map((n) => ({
        id: n.id,
        mapel: n.mapel.nama,
        semester: `${n.tahunAjaran.nama} (${n.tahunAjaran.semester})`,
        rataFormatif: n.rataFormatif !== null ? Number(n.rataFormatif) : null,
        rataSumatifHarian: n.rataSumatifHarian !== null ? Number(n.rataSumatifHarian) : null,
        nilaiSTS: n.nilaiSTS !== null ? Number(n.nilaiSTS) : null,
        nilaiSAS: n.nilaiSAS !== null ? Number(n.nilaiSAS) : null,
        nilaiAkhir: Number(n.nilaiAkhir),
      })),
      tahfiz: {
        setoranSaliha: setoranSaliha.map((s) => ({
          id: s.id,
          tanggal: s.tanggal.toISOString().slice(0, 10),
          juz: s.juz,
          surat: s.surat.namaSurat,
          ayatMulai: s.ayatMulai,
          ayatBerhenti: s.ayatBerhenti,
          musyrifNama: s.musyrifNama,
        })),
        ujianSaliha: ujianSaliha.map((u) => ({
          id: u.id,
          tanggal: u.tanggal.toISOString().slice(0, 10),
          juz: u.juz,
          nilaiTotal: Number(u.nilaiTotal),
          statusLulus: u.statusLulus,
        })),
        pembelajaranTakhossus: pembelajaranTakhossus.map((p) => ({
          id: p.id,
          tanggal: p.tanggal.toISOString().slice(0, 10),
          nilaiTotalPembelajaran: Number(p.nilaiTotalPembelajaran),
        })),
        ujianTakhossus: ujianTakhossus.map((u) => ({
          id: u.id,
          tanggal: u.tanggal.toISOString().slice(0, 10),
          nilaiTotal: Number(u.nilaiTotal),
          statusLulus: u.statusLulus,
        })),
      },
      tugas: tugasKelas.map((t) => ({
        id: t.id,
        judul: t.judul,
        mapel: t.mapel.nama,
        tenggat: t.tenggat.toISOString(),
        instruksi: t.instruksi,
        mediaKey: t.mediaKey,
        mediaName: t.mediaName,
        isHariIni: t.createdAt.toISOString().slice(0, 10) === todayIso,
      })),
      jurnal: jurnalKelas.map((j) => ({
        id: j.id,
        tanggal: j.tanggal.toISOString().slice(0, 10),
        mapel: j.mapel.nama,
        bab: j.bab,
        kegiatan: j.kegiatan,
        kejadianLuarBiasa: j.kejadianLuarBiasa,
        isHariIni: j.tanggal.toISOString().slice(0, 10) === todayIso,
      })),
      absensiRekap,
      absensiTerbaru: absensiList.map((a) => ({
        id: a.id,
        tanggal: a.tanggal.toISOString().slice(0, 10),
        status: a.status,
        catatan: a.catatan,
      })),
      totalTabungan: tabunganList.reduce((acc, t) => acc + Number(t.nominal), 0),
      tabunganRiwayat: tabunganList.map((t) => ({
        id: t.id,
        tanggal: t.tanggal.toISOString().slice(0, 10),
        nominal: Number(t.nominal),
        ceklisKesesuaian: t.ceklisKesesuaian,
        catatan: t.catatan,
      })),
      pembayaranTervalidasi: pembayaranTervalidasi.map((p) => ({
        id: p.id,
        jenis: p.jenis,
        periode: p.periode,
        nominal: Number(p.nominal),
        nominalTerbayar: Number(p.nominalTerbayar),
        status: p.status,
        tervalidasiPada: p.tervalidasiPada?.toISOString() ?? null,
      })),
    };
  }

  return (
    <DashboardShell user={user}>
      <div className="space-y-1">
        <h1 className="text-2xl font-bold text-slate-900">Dashboard Orang Tua / Wali</h1>
        <p className="text-sm text-slate-600">
          Pantau nilai akademik, hafalan tahfiz, kehadiran, tugas, jurnal, tabungan, dan pembayaran tervalidasi.
        </p>
      </div>
      <OrangTuaDashboard initialAnak={anakOptions} initialData={initialData} />
    </DashboardShell>
  );
}
