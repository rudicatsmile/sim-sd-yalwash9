import { describe, expect, it } from "vitest";
import {
  buildLegerRows,
  computeStatistikNilai,
  getPredikatDeskripsi,
  getPredikatHuruf,
} from "@/lib/reports/nilai-report";

describe("Laporan / Preview PDF Nilai", () => {
  it("mengonversi nilai angka menjadi huruf & deskripsi predikat dengan benar", () => {
    expect(getPredikatHuruf(95)).toBe("A");
    expect(getPredikatHuruf(82)).toBe("B");
    expect(getPredikatHuruf(74)).toBe("C");
    expect(getPredikatHuruf(65)).toBe("D");
    expect(getPredikatHuruf(null)).toBe("-");

    expect(getPredikatDeskripsi(90)).toContain("Sangat Baik");
    expect(getPredikatDeskripsi(null)).toBe("Belum Dinilai");
  });

  it("menghitung statistik kelas (rata-rata, tertinggi, terendah)", () => {
    expect(computeStatistikNilai([])).toEqual({
      count: 0,
      rataRata: null,
      tertinggi: null,
      terendah: null,
    });
    expect(computeStatistikNilai([80, 90, 85])).toEqual({
      count: 3,
      rataRata: 85,
      tertinggi: 90,
      terendah: 80,
    });
  });

  it("menyusun matriks leger semua mapel per siswa beserta jumlah dan rata-rata", () => {
    const siswa = [
      { id: "s1", nis: "101", nisn: "001", nama: "Ahmad" },
      { id: "s2", nis: "102", nisn: "002", nama: "Budi" },
    ];
    const mapels = [
      { id: "m1", kode: "MTK-1", nama: "Matematika" },
      { id: "m2", kode: "BIN-1", nama: "Bahasa Indonesia" },
    ];
    const nilai = [
      {
        siswaId: "s1",
        mapelId: "m1",
        rataFormatif: 80,
        rataSumatifHarian: 85,
        nilaiSTS: 90,
        nilaiSAS: 85,
        nilaiAkhir: 85,
      },
      {
        siswaId: "s1",
        mapelId: "m2",
        rataFormatif: 90,
        rataSumatifHarian: 90,
        nilaiSTS: 90,
        nilaiSAS: 100,
        nilaiAkhir: 95,
      },
    ];

    const leger = buildLegerRows(siswa, mapels, nilai);
    expect(leger[0].nilaiByMapel["m1"]).toBe(85);
    expect(leger[0].nilaiByMapel["m2"]).toBe(95);
    expect(leger[0].jumlah).toBe(180);
    expect(leger[0].rataRata).toBe(90);

    expect(leger[1].nilaiByMapel["m1"]).toBeNull();
    expect(leger[1].rataRata).toBeNull();
  });
});
