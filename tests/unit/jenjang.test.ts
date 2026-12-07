import { describe, it, expect } from "vitest";
import {
  JENJANG_PRESETS,
  jenjangCreateSchema,
  jenjangUpdateSchema,
} from "@/lib/config/jenjang";
import {
  buildEditKelasOptions,
  filterAndMapActiveKelas,
  formatKelasOptionLabel,
  formatKelasShortLabel,
} from "@/lib/config/kelas-label";

describe("Master Data Jenjang", () => {
  it("memvalidasi pembuatan jenjang dengan kode, nama, dan urutan yang benar", () => {
    const valid = jenjangCreateSchema.safeParse({
      kode: "1",
      nama: "Kelas 1 SD",
      urutan: 1,
    });
    expect(valid.success).toBe(true);
    if (valid.success) {
      expect(valid.data.isAktif).toBe(true);
    }

    const emptyKode = jenjangCreateSchema.safeParse({
      kode: "   ",
      nama: "Kelas 1",
    });
    expect(emptyKode.success).toBe(false);
  });

  it("menyediakan preset SD (1-6), SMP (7-9), dan SMA (X-XII)", () => {
    expect(JENJANG_PRESETS.SD.map((p) => p.kode)).toEqual(["1", "2", "3", "4", "5", "6"]);
    expect(JENJANG_PRESETS.SMP.map((p) => p.kode)).toEqual(["7", "8", "9"]);
    expect(JENJANG_PRESETS.SMA.map((p) => p.kode)).toEqual(["X", "XI", "XII"]);
  });

  it("mendukung pembaruan parsial (toggle isAktif / ubah nama)", () => {
    const toggle = jenjangUpdateSchema.safeParse({ isAktif: false });
    expect(toggle.success).toBe(true);

    const rename = jenjangUpdateSchema.safeParse({ kode: "IV", nama: "Kelas IV" });
    expect(rename.success).toBe(true);
  });

  it("menyaring kelas hanya dari jenjang aktif dan mengurutkan sesuai urutan jenjang", () => {
    const jenjangList = [
      { kode: "1", nama: "Kelas 1", urutan: 1, isAktif: true },
      { kode: "2", nama: "Kelas 2", urutan: 2, isAktif: true },
      { kode: "10", nama: "Kelas 10", urutan: 10, isAktif: true },
      { kode: "7", nama: "Kelas 7", urutan: 7, isAktif: false },
      { kode: "8", nama: "Kelas 8", urutan: 8, isAktif: false },
    ];
    const rawKelas = [
      { id: "k-7a", nama: "7A", jenjang: "7" },
      { id: "k-8a", nama: "8A", jenjang: "8" },
      { id: "k-10", nama: "10", jenjang: "10" },
      { id: "k-2b", nama: "2B", jenjang: "2" },
      { id: "k-2a", nama: "2A", jenjang: "2" },
      { id: "k-1", nama: "1", jenjang: "1" },
    ];

    const filtered = filterAndMapActiveKelas(rawKelas, jenjangList);
    expect(filtered.map((k) => k.id)).toEqual(["k-1", "k-2a", "k-2b", "k-10"]);
    expect(filtered[0]?.jenjangNama).toBe("Kelas 1");
  });

  it("memformat label kelas tanpa awalan ganda dan menyertakan kelas legacy saat edit", () => {
    expect(formatKelasShortLabel("1")).toBe("Kelas 1");
    expect(formatKelasShortLabel("Kelas 1")).toBe("Kelas 1");
    expect(formatKelasShortLabel("7A")).toBe("Kelas 7A");

    expect(
      formatKelasOptionLabel({ id: "1", nama: "1", jenjang: "1", jenjangNama: "Kelas 1" })
    ).toBe("Kelas 1");
    expect(
      formatKelasOptionLabel({ id: "2", nama: "2A", jenjang: "2", jenjangNama: "Kelas 2" })
    ).toBe("Kelas 2A (Kelas 2)");

    const active = [
      { id: "k-1", nama: "1", jenjang: "1", jenjangNama: "Kelas 1", jenjangUrutan: 1 },
    ];
    expect(buildEditKelasOptions(active, null)).toEqual(active);
    expect(buildEditKelasOptions(active, { id: "k-1", nama: "1", jenjang: "1" })).toEqual(
      active
    );

    const withLegacy = buildEditKelasOptions(active, {
      id: "k-7a",
      nama: "7A",
      jenjang: "7",
    });
    expect(withLegacy).toHaveLength(2);
    expect(formatKelasOptionLabel(withLegacy[0]!)).toBe("Kelas 7A (Jenjang Nonaktif)");
  });
});
