import { describe, it, expect } from "vitest";
import {
  JENJANG_PRESETS,
  jenjangCreateSchema,
  jenjangUpdateSchema,
} from "@/lib/config/jenjang";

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
});
