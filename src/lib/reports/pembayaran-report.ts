export type PembayaranStatus = "BELUM" | "SEBAGIAN" | "LUNAS" | "TERVALIDASI";
export type PembayaranJenis = "SPP" | "DAFTAR_ULANG";

export interface PembayaranReportItem {
  id: string;
  jenis: PembayaranJenis;
  periode: string;
  nominal: number;
  nominalTerbayar: number;
  status: PembayaranStatus;
  catatan: string | null;
  createdAt: string;
  tervalidasiPada: string | null;
  siswa: {
    id: string;
    nis: string;
    nama: string;
    kelasNama: string;
  };
  tahunAjaranLabel: string;
  dicatatOlehNama: string;
  tervalidasiOlehNama: string | null;
}

export interface PembayaranFilterParams {
  jenisFilter?: string;
  statusFilter?: string;
  kelasFilter?: string;
  searchQuery?: string;
}

export function formatRupiah(nominal: number): string {
  return `Rp ${Math.round(nominal).toLocaleString("id-ID")}`;
}

export function formatJenisPembayaran(jenis: PembayaranJenis): string {
  return jenis === "DAFTAR_ULANG" ? "Daftar Ulang" : "SPP";
}

export function getUniquePembayaranKelas(items: PembayaranReportItem[]): string[] {
  const set = new Set<string>();
  for (const item of items) {
    if (item.siswa.kelasNama && item.siswa.kelasNama !== "-") {
      set.add(item.siswa.kelasNama);
    }
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b, "id", { numeric: true }));
}

export function filterPembayaranList<
  T extends {
    jenis: PembayaranJenis;
    periode: string;
    status: PembayaranStatus;
    catatan: string | null;
    siswa: { nis: string; nama: string; kelasNama?: string; kelas?: { nama: string } | null };
  },
>(items: T[], params: PembayaranFilterParams): T[] {
  const jenis = params.jenisFilter?.trim() || "ALL";
  const status = params.statusFilter?.trim() || "ALL";
  const kelas = params.kelasFilter?.trim() || "ALL";
  const q = params.searchQuery?.trim().toLowerCase() || "";

  return items.filter((item) => {
    const kelasNama = item.siswa.kelasNama ?? item.siswa.kelas?.nama ?? "-";
    if (jenis !== "ALL" && item.jenis !== jenis) return false;
    if (status !== "ALL" && item.status !== status) return false;
    if (kelas !== "ALL" && kelasNama !== kelas) return false;
    if (q) {
      const hay = `${item.siswa.nama} ${item.siswa.nis} ${kelasNama} ${item.periode} ${item.catatan ?? ""}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export function computePembayaranSummary(
  items: Array<{ nominal: number; nominalTerbayar: number; status: PembayaranStatus }>
) {
  let totalTagihan = 0;
  let totalTerbayar = 0;
  let totalSisa = 0;
  let countBelum = 0;
  let countSebagian = 0;
  let countLunas = 0;
  let countTervalidasi = 0;

  for (const item of items) {
    totalTagihan += item.nominal;
    totalTerbayar += item.nominalTerbayar;
    totalSisa += Math.max(0, item.nominal - item.nominalTerbayar);
    if (item.status === "BELUM") countBelum += 1;
    else if (item.status === "SEBAGIAN") countSebagian += 1;
    else if (item.status === "LUNAS") countLunas += 1;
    else if (item.status === "TERVALIDASI") countTervalidasi += 1;
  }

  return {
    count: items.length,
    totalTagihan,
    totalTerbayar,
    totalSisa,
    countBelum,
    countSebagian,
    countLunas,
    countTervalidasi,
  };
}
