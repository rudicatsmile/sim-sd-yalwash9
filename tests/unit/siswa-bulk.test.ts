import { describe, expect, it } from "vitest";
import {
  getSiswaDeleteBlockingReasons,
  siswaBulkActionSchema,
  toggleSelectFilteredIds,
  type SiswaHistoryCounts,
} from "@/lib/validators/siswa-bulk";

const emptyHistory: SiswaHistoryCounts = {
  absensi: 0,
  tabungan: 0,
  pembayaran: 0,
  nilaiFormatif: 0,
  nilaiSumatif: 0,
  nilaiSTS: 0,
  nilaiSAS: 0,
  setoranSaliha: 0,
  ujianSaliha: 0,
  pembelajaranTakhossus: 0,
  ujianTakhossus: 0,
};

describe("siswa-bulk helpers", () => {
  it("memvalidasi skema aksi massal SET_KELAS dan DELETE", () => {
    expect(
      siswaBulkActionSchema.safeParse({
        action: "SET_KELAS",
        siswaIds: ["s1", "s2"],
        kelasId: "k1",
      }).success
    ).toBe(true);

    expect(
      siswaBulkActionSchema.safeParse({
        action: "SET_KELAS",
        siswaIds: ["s1"],
        kelasId: null,
      }).success
    ).toBe(true);

    expect(
      siswaBulkActionSchema.safeParse({
        action: "DELETE",
        siswaIds: [],
      }).success
    ).toBe(false);
  });

  it("mendeteksi riwayat akademik dan keuangan yang memblokir hapus siswa", () => {
    expect(getSiswaDeleteBlockingReasons(emptyHistory)).toEqual([]);

    expect(
      getSiswaDeleteBlockingReasons({ ...emptyHistory, absensi: 2 })
    ).toEqual(["riwayat akademik (nilai/absensi/tahfiz)"]);

    expect(
      getSiswaDeleteBlockingReasons({ ...emptyHistory, pembayaran: 1 })
    ).toEqual(["riwayat keuangan (tabungan/pembayaran)"]);

    expect(
      getSiswaDeleteBlockingReasons({ ...emptyHistory, nilaiSTS: 1, tabungan: 3 })
    ).toEqual([
      "riwayat akademik (nilai/absensi/tahfiz)",
      "riwayat keuangan (tabungan/pembayaran)",
    ]);
  });

  it("memilih dan membatalkan hanya baris yang sedang terfilter", () => {
    const selected1 = toggleSelectFilteredIds(["s-hidden"], ["s-1", "s-2"], true);
    expect(selected1).toEqual(["s-hidden", "s-1", "s-2"]);

    const selected2 = toggleSelectFilteredIds(selected1, ["s-1", "s-2"], false);
    expect(selected2).toEqual(["s-hidden"]);
  });
});
