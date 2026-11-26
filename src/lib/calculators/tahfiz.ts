import type { ProgramKeagamaan, StatusKelulusan } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { round2 } from "@/lib/calculators/nilai";

export interface SalihaKriteria {
  bobotTajwid: number;
  bobotTahfiz: number;
  bobotFashohah: number;
  bobotKelancaran: number;
  nilaiMinimumLulus: number;
  batasMinimumPerKomponen: number | null;
}

export interface TakhossusKriteria {
  bobotHafalanSurat: number;
  bobotHafalanDoa: number;
  bobotMateriTakhossus: number;
  nilaiMinimumLulus: number;
  batasMinimumPerKomponen: number | null;
}

export const DEFAULT_SALIHA_KRITERIA: SalihaKriteria = {
  bobotTajwid: 25,
  bobotTahfiz: 35,
  bobotFashohah: 20,
  bobotKelancaran: 20,
  nilaiMinimumLulus: 75,
  batasMinimumPerKomponen: null,
};

export const DEFAULT_TAKHOSSUS_KRITERIA: TakhossusKriteria = {
  bobotHafalanSurat: 34,
  bobotHafalanDoa: 33,
  bobotMateriTakhossus: 33,
  nilaiMinimumLulus: 75,
  batasMinimumPerKomponen: null,
};

export function evaluateSalihaExam(
  scores: { tajwid: number; tahfiz: number; fashohah: number; kelancaran: number },
  kriteria: SalihaKriteria
): { nilaiTotal: number; statusLulus: StatusKelulusan } {
  const nilaiTotal = round2(
    (scores.tajwid * kriteria.bobotTajwid +
      scores.tahfiz * kriteria.bobotTahfiz +
      scores.fashohah * kriteria.bobotFashohah +
      scores.kelancaran * kriteria.bobotKelancaran) /
      100
  );

  const passedMinTotal = nilaiTotal >= kriteria.nilaiMinimumLulus;
  const passedComponentFloor =
    kriteria.batasMinimumPerKomponen === null ||
    (scores.tajwid >= kriteria.batasMinimumPerKomponen &&
      scores.tahfiz >= kriteria.batasMinimumPerKomponen &&
      scores.fashohah >= kriteria.batasMinimumPerKomponen &&
      scores.kelancaran >= kriteria.batasMinimumPerKomponen);

  return {
    nilaiTotal,
    statusLulus: passedMinTotal && passedComponentFloor ? "LULUS" : "TIDAK_LULUS",
  };
}

export function evaluateTakhossusPembelajaran(scores: {
  formatifHarian: number;
  sumatifHarian: number;
  progresBacaan: number;
}): number {
  return round2(
    (scores.formatifHarian + scores.sumatifHarian + scores.progresBacaan) / 3
  );
}

export function evaluateTakhossusExam(
  scores: { hafalanSurat: number; hafalanDoa: number; materiTakhossus: number },
  kriteria: TakhossusKriteria
): { nilaiTotal: number; statusLulus: StatusKelulusan } {
  const nilaiTotal = round2(
    (scores.hafalanSurat * kriteria.bobotHafalanSurat +
      scores.hafalanDoa * kriteria.bobotHafalanDoa +
      scores.materiTakhossus * kriteria.bobotMateriTakhossus) /
      100
  );

  const passedMinTotal = nilaiTotal >= kriteria.nilaiMinimumLulus;
  const passedComponentFloor =
    kriteria.batasMinimumPerKomponen === null ||
    (scores.hafalanSurat >= kriteria.batasMinimumPerKomponen &&
      scores.hafalanDoa >= kriteria.batasMinimumPerKomponen &&
      scores.materiTakhossus >= kriteria.batasMinimumPerKomponen);

  return {
    nilaiTotal,
    statusLulus: passedMinTotal && passedComponentFloor ? "LULUS" : "TIDAK_LULUS",
  };
}

export async function getKriteriaTahfiz(program: "SALIHA"): Promise<SalihaKriteria>;
export async function getKriteriaTahfiz(program: "TAKHOSSUS"): Promise<TakhossusKriteria>;
export async function getKriteriaTahfiz(
  program: ProgramKeagamaan
): Promise<SalihaKriteria | TakhossusKriteria> {
  const row = await prisma.kriteriaTahfizConfig.findUnique({ where: { program } });
  if (program === "SALIHA") {
    if (!row) return DEFAULT_SALIHA_KRITERIA;
    const b = row.bobotKomponenJson as Record<string, number>;
    return {
      bobotTajwid: b.bobotTajwid ?? DEFAULT_SALIHA_KRITERIA.bobotTajwid,
      bobotTahfiz: b.bobotTahfiz ?? DEFAULT_SALIHA_KRITERIA.bobotTahfiz,
      bobotFashohah: b.bobotFashohah ?? DEFAULT_SALIHA_KRITERIA.bobotFashohah,
      bobotKelancaran: b.bobotKelancaran ?? DEFAULT_SALIHA_KRITERIA.bobotKelancaran,
      nilaiMinimumLulus: Number(row.nilaiMinimumLulus),
      batasMinimumPerKomponen:
        row.batasMinimumPerKomponen !== null
          ? Number(row.batasMinimumPerKomponen)
          : null,
    } satisfies SalihaKriteria;
  }

  if (!row) return DEFAULT_TAKHOSSUS_KRITERIA;
  const b = row.bobotKomponenJson as Record<string, number>;
  return {
    bobotHafalanSurat: b.bobotHafalanSurat ?? DEFAULT_TAKHOSSUS_KRITERIA.bobotHafalanSurat,
    bobotHafalanDoa: b.bobotHafalanDoa ?? DEFAULT_TAKHOSSUS_KRITERIA.bobotHafalanDoa,
    bobotMateriTakhossus:
      b.bobotMateriTakhossus ?? DEFAULT_TAKHOSSUS_KRITERIA.bobotMateriTakhossus,
    nilaiMinimumLulus: Number(row.nilaiMinimumLulus),
    batasMinimumPerKomponen:
      row.batasMinimumPerKomponen !== null ? Number(row.batasMinimumPerKomponen) : null,
  } satisfies TakhossusKriteria;
}
