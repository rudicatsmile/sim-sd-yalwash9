import { describe, expect, it } from "vitest";
import {
  filterSiswaOptions,
  getUniqueKelasOptions,
  type SiswaPickerOption,
} from "@/components/ui/siswa-picker";

const SAMPLE_150: SiswaPickerOption[] = Array.from({ length: 150 }, (_, idx) => {
  const num = idx + 1;
  const kelas = ["1A", "2A", "3B", "6A"][idx % 4];
  return {
    id: `siswa-${num}`,
    nis: `2026${String(num).padStart(4, "0")}`,
    nama: num === 142 ? "Zaki Mubarak" : `Siswa Uji ${num}`,
    kelasNama: kelas,
  };
});

describe("SiswaPicker helpers (>100 siswa)", () => {
  it("mengekstrak daftar kelas unik terurut alami dan mengabaikan tanda '-'", () => {
    const withEmpty = [...SAMPLE_150, { id: "x", nis: "000", nama: "Tanpa Kelas", kelasNama: "-" }];
    expect(getUniqueKelasOptions(withEmpty)).toEqual(["1A", "2A", "3B", "6A"]);
  });

  it("menyaring siswa berdasarkan kelas dan pencarian nama/NIS (case-insensitive)", () => {
    const byKelas = filterSiswaOptions(SAMPLE_150, { kelasFilter: "2A" });
    expect(byKelas.length).toBeGreaterThan(30);
    expect(byKelas.every((s) => s.kelasNama === "2A")).toBe(true);

    const byNama = filterSiswaOptions(SAMPLE_150, {
      kelasFilter: "ALL",
      searchQuery: "zaki",
    });
    expect(byNama.map((s) => s.id)).toEqual(["siswa-142"]);

    const byNis = filterSiswaOptions(SAMPLE_150, {
      kelasFilter: "2A",
      searchQuery: "20260142",
    });
    expect(byNis.map((s) => s.id)).toEqual(["siswa-142"]);
  });
});
