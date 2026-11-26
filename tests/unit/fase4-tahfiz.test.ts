import { describe, expect, it } from "vitest";
import {
  DEFAULT_SALIHA_KRITERIA,
  DEFAULT_TAKHOSSUS_KRITERIA,
  evaluateSalihaExam,
  evaluateTakhossusExam,
  evaluateTakhossusPembelajaran,
} from "@/lib/calculators/tahfiz";
import {
  kriteriaSalihaConfigSchema,
  setoranSalihaSchema,
} from "@/lib/validators/fase4";
import { DAFTAR_114_SURAT } from "@/lib/keagamaan/surat-data";

describe("Fase 4 - Kalkulator Tahfiz & Validator Keagamaan", () => {
  it("memiliki daftar lengkap 114 surat Al-Qur'an", () => {
    expect(DAFTAR_114_SURAT).toHaveLength(114);
    expect(DAFTAR_114_SURAT[0].namaSurat).toBe("Al-Fatihah");
    expect(DAFTAR_114_SURAT[0].jumlahAyat).toBe(7);
    expect(DAFTAR_114_SURAT[113].namaSurat).toBe("An-Nas");
  });

  it("FR-KG-02: menolak ayat berhenti < ayat mulai", () => {
    const res = setoranSalihaSchema.safeParse({
      siswaId: "s1",
      tanggal: "2026-11-26",
      juz: 30,
      suratId: "sr1",
      ayatMulai: 10,
      ayatBerhenti: 5,
      musyrifNama: "Ustadz Farhan",
    });
    expect(res.success).toBe(false);
  });

  it("FR-KG-03: menghitung nilai total ujian Saliha dan status LULUS / TIDAK_LULUS", () => {
    const pass = evaluateSalihaExam(
      { tajwid: 80, tahfiz: 80, fashohah: 80, kelancaran: 80 },
      DEFAULT_SALIHA_KRITERIA
    );
    expect(pass.nilaiTotal).toBe(80);
    expect(pass.statusLulus).toBe("LULUS");

    const fail = evaluateSalihaExam(
      { tajwid: 70, tahfiz: 70, fashohah: 70, kelancaran: 70 },
      DEFAULT_SALIHA_KRITERIA
    );
    expect(fail.nilaiTotal).toBe(70);
    expect(fail.statusLulus).toBe("TIDAK_LULUS");

    const failComponentFloor = evaluateSalihaExam(
      { tajwid: 95, tahfiz: 95, fashohah: 95, kelancaran: 50 },
      { ...DEFAULT_SALIHA_KRITERIA, batasMinimumPerKomponen: 65 }
    );
    expect(failComponentFloor.statusLulus).toBe("TIDAK_LULUS");
  });

  it("FR-KG-04 & FR-KG-05: menghitung nilai pembelajaran & ujian Takhossus serta validasi bobot", () => {
    expect(
      evaluateTakhossusPembelajaran({
        formatifHarian: 80,
        sumatifHarian: 85,
        progresBacaan: 90,
      })
    ).toBe(85);

    const exam = evaluateTakhossusExam(
      { hafalanSurat: 90, hafalanDoa: 80, materiTakhossus: 70 },
      DEFAULT_TAKHOSSUS_KRITERIA
    );
    expect(exam.nilaiTotal).toBe(80.1);
    expect(exam.statusLulus).toBe("LULUS");

    expect(
      kriteriaSalihaConfigSchema.safeParse({
        program: "SALIHA",
        bobotTajwid: 50,
        bobotTahfiz: 50,
        bobotFashohah: 10,
        bobotKelancaran: 10,
        nilaiMinimumLulus: 75,
      }).success
    ).toBe(false);
  });
});
