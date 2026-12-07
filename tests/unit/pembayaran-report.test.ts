import { describe, expect, it } from "vitest";
import {
  computePembayaranSummary,
  filterPembayaranList,
  formatJenisPembayaran,
  formatRupiah,
  getUniquePembayaranKelas,
  type PembayaranReportItem,
} from "../../src/lib/reports/pembayaran-report";

const sampleItems: PembayaranReportItem[] = [
  {
    id: "pay-1",
    jenis: "SPP",
    periode: "Juli 2026",
    nominal: 150000,
    nominalTerbayar: 150000,
    status: "TERVALIDASI",
    catatan: "Lunas tepat waktu",
    createdAt: "2026-07-10T08:00:00.000Z",
    tervalidasiPada: "2026-07-10T09:00:00.000Z",
    siswa: {
      id: "s-1",
      nis: "2026001",
      nama: "Ahmad Fauzi",
      kelasNama: "7A",
    },
    tahunAjaranLabel: "2026/2027",
    dicatatOlehNama: "Staf TU",
    tervalidasiOlehNama: "Kepala TU",
  },
  {
    id: "pay-2",
    jenis: "SPP",
    periode: "Agustus 2026",
    nominal: 150000,
    nominalTerbayar: 75000,
    status: "SEBAGIAN",
    catatan: "Cicilan pertama",
    createdAt: "2026-08-05T08:00:00.000Z",
    tervalidasiPada: null,
    siswa: {
      id: "s-2",
      nis: "2026002",
      nama: "Budi Santoso",
      kelasNama: "7B",
    },
    tahunAjaranLabel: "2026/2027",
    dicatatOlehNama: "Staf TU",
    tervalidasiOlehNama: null,
  },
  {
    id: "pay-3",
    jenis: "DAFTAR_ULANG",
    periode: "2026",
    nominal: 500000,
    nominalTerbayar: 0,
    status: "BELUM",
    catatan: null,
    createdAt: "2026-07-01T08:00:00.000Z",
    tervalidasiPada: null,
    siswa: {
      id: "s-3",
      nis: "2026003",
      nama: "Citra Dewi",
      kelasNama: "8A",
    },
    tahunAjaranLabel: "2026/2027",
    dicatatOlehNama: "Staf TU",
    tervalidasiOlehNama: null,
  },
  {
    id: "pay-4",
    jenis: "DAFTAR_ULANG",
    periode: "2026",
    nominal: 500000,
    nominalTerbayar: 500000,
    status: "LUNAS",
    catatan: "Menunggu validasi",
    createdAt: "2026-07-02T08:00:00.000Z",
    tervalidasiPada: null,
    siswa: {
      id: "s-4",
      nis: "2026004",
      nama: "Dian Pratama",
      kelasNama: "10A",
    },
    tahunAjaranLabel: "2026/2027",
    dicatatOlehNama: "Staf TU",
    tervalidasiOlehNama: null,
  },
];

describe("pembayaran-report helpers", () => {
  it("formats rupiah and jenis labels cleanly", () => {
    expect(formatRupiah(150000)).toBe("Rp 150.000");
    expect(formatRupiah(0)).toBe("Rp 0");
    expect(formatJenisPembayaran("SPP")).toBe("SPP");
    expect(formatJenisPembayaran("DAFTAR_ULANG")).toBe("Daftar Ulang");
  });

  it("extracts and sorts unique kelas names numerically", () => {
    const itemsWithBlank: PembayaranReportItem[] = [
      ...sampleItems,
      {
        ...sampleItems[0],
        id: "pay-5",
        siswa: { ...sampleItems[0].siswa, kelasNama: "-" },
      },
    ];
    expect(getUniquePembayaranKelas(itemsWithBlank)).toEqual(["7A", "7B", "8A", "10A"]);
  });

  it("filters by jenis, status, kelas, and search query", () => {
    expect(filterPembayaranList(sampleItems, {})).toHaveLength(4);
    expect(filterPembayaranList(sampleItems, { jenisFilter: "SPP" })).toHaveLength(2);
    expect(filterPembayaranList(sampleItems, { statusFilter: "BELUM" })).toHaveLength(1);
    expect(filterPembayaranList(sampleItems, { kelasFilter: "7B" })).toHaveLength(1);
    expect(filterPembayaranList(sampleItems, { searchQuery: "2026003" })).toEqual([
      sampleItems[2],
    ]);
    expect(filterPembayaranList(sampleItems, { searchQuery: "cicilan" })).toEqual([
      sampleItems[1],
    ]);
  });

  it("supports PembayaranManager shape with nested siswa.kelas.nama", () => {
    const nestedItems = [
      {
        id: "n-1",
        jenis: "SPP" as const,
        periode: "September 2026",
        status: "LUNAS" as const,
        catatan: null,
        siswa: { nis: "1001", nama: "Eko", kelas: { nama: "9C" } },
      },
    ];
    expect(filterPembayaranList(nestedItems, { kelasFilter: "9C", searchQuery: "september" })).toHaveLength(1);
    expect(filterPembayaranList(nestedItems, { kelasFilter: "7A" })).toHaveLength(0);
  });

  it("computes payment summary totals and status breakdown accurately", () => {
    const summary = computePembayaranSummary([
      ...sampleItems,
      {
        nominal: 100000,
        nominalTerbayar: 120000,
        status: "TERVALIDASI",
      },
    ]);

    expect(summary).toEqual({
      count: 5,
      totalTagihan: 1400000,
      totalTerbayar: 845000,
      totalSisa: 575000,
      countBelum: 1,
      countSebagian: 1,
      countLunas: 1,
      countTervalidasi: 2,
    });
  });
});
