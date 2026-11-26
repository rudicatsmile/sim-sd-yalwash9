import { describe, expect, it } from "vitest";
import { computeNilaiAkhir } from "@/lib/calculators/nilai";
import { bobotConfigSchema, formatifBulkSchema } from "@/lib/validators/fase3";

describe("Fase 3 - Kalkulator Nilai & Validator Bobot", () => {
  it("FR-NL-04: menghitung nilai akhir mapel sesuai bobot kustom", () => {
    const nilai = computeNilaiAkhir(
      {
        rataFormatif: 80,
        rataSumatifHarian: 90,
        nilaiSTS: 85,
        nilaiSAS: 95,
      },
      {
        bobotFormatif: 20,
        bobotSumatifHarian: 20,
        bobotSTS: 30,
        bobotSAS: 30,
        modeKomponenKosong: "ABAIKAN_DAN_RENORMALISASI",
      }
    );
    // (80*20 + 90*20 + 85*30 + 95*30) / 100 = 88
    expect(nilai).toBe(88);
  });

  it("FR-NL-04: menangani komponen kosong sesuai mode ABAIKAN_DAN_RENORMALISASI vs HITUNG_NOL", () => {
    const partial = {
      rataFormatif: 80,
      rataSumatifHarian: 100,
      nilaiSTS: null,
      nilaiSAS: null,
    };

    const renorm = computeNilaiAkhir(partial, {
      bobotFormatif: 25,
      bobotSumatifHarian: 25,
      bobotSTS: 25,
      bobotSAS: 25,
      modeKomponenKosong: "ABAIKAN_DAN_RENORMALISASI",
    });
    expect(renorm).toBe(90);

    const zeroMode = computeNilaiAkhir(partial, {
      bobotFormatif: 25,
      bobotSumatifHarian: 25,
      bobotSTS: 25,
      bobotSAS: 25,
      modeKomponenKosong: "HITUNG_NOL",
    });
    expect(zeroMode).toBe(45);
  });

  it("FR-NL-05: menolak total bobot selain 100%", () => {
    const bad = bobotConfigSchema.safeParse({
      tahunAjaranId: "t1",
      bobotFormatif: 30,
      bobotSumatifHarian: 30,
      bobotSTS: 20,
      bobotSAS: 10,
      modeKomponenKosong: "ABAIKAN_DAN_RENORMALISASI",
    });
    expect(bad.success).toBe(false);
  });

  it("FR-NL-01: menolak skala nilai di luar 0-100", () => {
    expect(
      formatifBulkSchema.safeParse({
        kelasId: "k1",
        mapelId: "m1",
        tanggal: "2026-11-26",
        bab: "Bab 1",
        subbab: "Sub 1",
        items: [{ siswaId: "s1", nilai: 105 }],
      }).success
    ).toBe(false);
  });
});
