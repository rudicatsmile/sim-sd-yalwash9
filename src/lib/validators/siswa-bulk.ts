import { z } from "zod";

export const siswaBulkActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("SET_KELAS"),
    siswaIds: z.array(z.string().min(1)).min(1, "Pilih minimal satu siswa."),
    kelasId: z.string().nullable(),
  }),
  z.object({
    action: z.literal("DELETE"),
    siswaIds: z.array(z.string().min(1)).min(1, "Pilih minimal satu siswa."),
  }),
]);

export interface SiswaHistoryCounts {
  absensi: number;
  tabungan: number;
  pembayaran: number;
  nilaiFormatif: number;
  nilaiSumatif: number;
  nilaiSTS: number;
  nilaiSAS: number;
  setoranSaliha: number;
  ujianSaliha: number;
  pembelajaranTakhossus: number;
  ujianTakhossus: number;
}

/**
 * Mengembalikan daftar alasan jika siswa masih memiliki catatan akademik atau keuangan
 * yang melarang penghapusan data master siswa.
 */
export function getSiswaDeleteBlockingReasons(count: SiswaHistoryCounts): string[] {
  const hasAcademicRecords =
    count.absensi > 0 ||
    count.nilaiFormatif > 0 ||
    count.nilaiSumatif > 0 ||
    count.nilaiSTS > 0 ||
    count.nilaiSAS > 0 ||
    count.setoranSaliha > 0 ||
    count.ujianSaliha > 0 ||
    count.pembelajaranTakhossus > 0 ||
    count.ujianTakhossus > 0;

  const hasFinancialRecords = count.tabungan > 0 || count.pembayaran > 0;

  const reasons: string[] = [];
  if (hasAcademicRecords) reasons.push("riwayat akademik (nilai/absensi/tahfiz)");
  if (hasFinancialRecords) reasons.push("riwayat keuangan (tabungan/pembayaran)");
  return reasons;
}

/**
 * Menghitung daftar ID terpilih baru saat toggle "pilih semua" pada baris yang sedang tampil/terfilter.
 */
export function toggleSelectFilteredIds(
  currentSelected: string[],
  visibleIds: string[],
  selectAll: boolean
): string[] {
  const next = new Set(currentSelected);
  if (selectAll) {
    for (const id of visibleIds) next.add(id);
  } else {
    for (const id of visibleIds) next.delete(id);
  }
  return Array.from(next);
}
