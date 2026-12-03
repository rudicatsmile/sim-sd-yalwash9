export type NilaiReportMode = "mapel" | "leger" | "rapor";

export interface ReportSiswaItem {
  id: string;
  nis: string;
  nisn: string;
  nama: string;
}

export interface ReportMapelItem {
  id: string;
  kode: string;
  nama: string;
}

export interface ReportNilaiRow {
  siswaId: string;
  mapelId: string;
  rataFormatif: number | null;
  rataSumatifHarian: number | null;
  nilaiSTS: number | null;
  nilaiSAS: number | null;
  nilaiAkhir: number;
}

export function getPredikatHuruf(nilai: number | null | undefined): string {
  if (nilai === null || nilai === undefined || Number.isNaN(nilai)) return "-";
  if (nilai >= 90) return "A";
  if (nilai >= 80) return "B";
  if (nilai >= 70) return "C";
  return "D";
}

export function getPredikatDeskripsi(nilai: number | null | undefined): string {
  if (nilai === null || nilai === undefined || Number.isNaN(nilai)) return "Belum Dinilai";
  if (nilai >= 90) return "A (Sangat Baik)";
  if (nilai >= 80) return "B (Baik)";
  if (nilai >= 70) return "C (Cukup)";
  return "D (Perlu Bimbingan)";
}

export function computeStatistikNilai(values: number[]): {
  count: number;
  rataRata: number | null;
  tertinggi: number | null;
  terendah: number | null;
} {
  if (values.length === 0) {
    return { count: 0, rataRata: null, tertinggi: null, terendah: null };
  }
  const sum = values.reduce((acc, v) => acc + v, 0);
  return {
    count: values.length,
    rataRata: Number((sum / values.length).toFixed(2)),
    tertinggi: Math.max(...values),
    terendah: Math.min(...values),
  };
}

export interface LegerStudentRow {
  siswa: ReportSiswaItem;
  nilaiByMapel: Record<string, number | null>;
  jumlah: number;
  rataRata: number | null;
}

export function buildLegerRows(
  siswaList: ReportSiswaItem[],
  mapelList: ReportMapelItem[],
  nilaiRows: ReportNilaiRow[]
): LegerStudentRow[] {
  const lookup = new Map<string, number>();
  for (const r of nilaiRows) {
    lookup.set(`${r.siswaId}:${r.mapelId}`, r.nilaiAkhir);
  }

  return siswaList.map((siswa) => {
    const nilaiByMapel: Record<string, number | null> = {};
    let sum = 0;
    let count = 0;
    for (const m of mapelList) {
      const val = lookup.get(`${siswa.id}:${m.id}`) ?? null;
      nilaiByMapel[m.id] = val;
      if (val !== null) {
        sum += val;
        count += 1;
      }
    }
    return {
      siswa,
      nilaiByMapel,
      jumlah: Number(sum.toFixed(2)),
      rataRata: count > 0 ? Number((sum / count).toFixed(2)) : null,
    };
  });
}
