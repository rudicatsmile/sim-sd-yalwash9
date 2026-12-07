import type { ModeKomponenKosong, Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";

export interface BobotSpec {
  bobotFormatif: number;
  bobotSumatifHarian: number;
  bobotSTS: number;
  bobotSAS: number;
  modeKomponenKosong: ModeKomponenKosong;
}

export const DEFAULT_BOBOT: BobotSpec = {
  bobotFormatif: 25,
  bobotSumatifHarian: 25,
  bobotSTS: 25,
  bobotSAS: 25,
  modeKomponenKosong: "ABAIKAN_DAN_RENORMALISASI",
};

export function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export function averageNumbers(values: number[]): number | null {
  if (values.length === 0) return null;
  const total = values.reduce((acc, v) => acc + v, 0);
  return round2(total / values.length);
}

/**
 * Menghitung Nilai Akhir Mapel berdasarkan rata-rata komponen dan bobot konfigurasi.
 */
export function computeNilaiAkhir(
  components: {
    rataFormatif: number | null;
    rataSumatifHarian: number | null;
    nilaiSTS: number | null;
    nilaiSAS: number | null;
  },
  bobot: BobotSpec
): number {
  const entries: Array<{ value: number | null; weight: number }> = [
    { value: components.rataFormatif, weight: bobot.bobotFormatif },
    { value: components.rataSumatifHarian, weight: bobot.bobotSumatifHarian },
    { value: components.nilaiSTS, weight: bobot.bobotSTS },
    { value: components.nilaiSAS, weight: bobot.bobotSAS },
  ];

  if (bobot.modeKomponenKosong === "HITUNG_NOL") {
    const sum = entries.reduce(
      (acc, item) => acc + ((item.value ?? 0) * item.weight) / 100,
      0
    );
    return round2(sum);
  }

  // ABAIKAN_DAN_RENORMALISASI
  const filled = entries.filter((e) => e.value !== null && e.weight > 0);
  const totalWeight = filled.reduce((acc, e) => acc + e.weight, 0);
  if (totalWeight <= 0) return 0;

  const weightedSum = filled.reduce((acc, e) => acc + (e.value as number) * e.weight, 0);
  return round2(weightedSum / totalWeight);
}

export async function resolveBobotConfig(
  tx: Prisma.TransactionClient,
  params: { tahunAjaranId: string; mapelId: string; jenjang: string }
): Promise<BobotSpec> {
  const candidates = await tx.bobotNilaiConfig.findMany({
    where: {
      tahunAjaranId: params.tahunAjaranId,
      OR: [
        { mapelId: params.mapelId },
        { jenjang: params.jenjang, mapelId: null },
        { jenjang: null, mapelId: null },
      ],
    },
    orderBy: [{ updatedAt: "desc" }],
  });

  const byMapel = candidates.find((c) => c.mapelId === params.mapelId);
  const byJenjang = candidates.find(
    (c) => c.mapelId === null && c.jenjang === params.jenjang
  );
  const byGlobal = candidates.find((c) => c.mapelId === null && c.jenjang === null);
  const chosen = byMapel ?? byJenjang ?? byGlobal;

  if (!chosen) return DEFAULT_BOBOT;
  return {
    bobotFormatif: chosen.bobotFormatif,
    bobotSumatifHarian: chosen.bobotSumatifHarian,
    bobotSTS: chosen.bobotSTS,
    bobotSAS: chosen.bobotSAS,
    modeKomponenKosong: chosen.modeKomponenKosong,
  };
}

/**
 * Menghitung ulang dan menyimpan NilaiMapel untuk satu (siswaId, mapelId, tahunAjaranId).
 * Melewati perhitungan bila periode semester sudah dikunci (nilaiTerkunci = true).
 */
export async function recalculateNilaiMapelForStudent(
  tx: Prisma.TransactionClient,
  params: { siswaId: string; mapelId: string; tahunAjaranId: string }
) {
  const [tahun, mapel, formatifs, sumatifs, sts, sas] = await Promise.all([
    tx.tahunAjaran.findUnique({
      where: { id: params.tahunAjaranId },
      select: { nilaiTerkunci: true },
    }),
    tx.mataPelajaran.findUnique({
      where: { id: params.mapelId },
      select: { jenjang: true },
    }),
    tx.nilaiFormatif.findMany({
      where: params,
      select: { nilai: true },
    }),
    tx.nilaiSumatifHarian.findMany({
      where: params,
      select: { nilai: true },
    }),
    tx.nilaiSTS.findUnique({
      where: { siswaId_mapelId_tahunAjaranId: params },
      select: { nilai: true },
    }),
    tx.nilaiSAS.findUnique({
      where: { siswaId_mapelId_tahunAjaranId: params },
      select: { nilai: true },
    }),
  ]);

  if (tahun?.nilaiTerkunci) {
    return null;
  }

  const bobot = await resolveBobotConfig(tx, {
    tahunAjaranId: params.tahunAjaranId,
    mapelId: params.mapelId,
    jenjang: mapel?.jenjang ?? "7",
  });

  const rataFormatif = averageNumbers(formatifs.map((f) => Number(f.nilai)));
  const rataSumatifHarian = averageNumbers(sumatifs.map((s) => Number(s.nilai)));
  const nilaiSTS = sts ? Number(sts.nilai) : null;
  const nilaiSAS = sas ? Number(sas.nilai) : null;

  if (
    rataFormatif === null &&
    rataSumatifHarian === null &&
    nilaiSTS === null &&
    nilaiSAS === null
  ) {
    await tx.nilaiMapel.deleteMany({ where: params });
    return null;
  }

  const nilaiAkhir = computeNilaiAkhir(
    { rataFormatif, rataSumatifHarian, nilaiSTS, nilaiSAS },
    bobot
  );

  return tx.nilaiMapel.upsert({
    where: { siswaId_mapelId_tahunAjaranId: params },
    create: {
      siswaId: params.siswaId,
      mapelId: params.mapelId,
      tahunAjaranId: params.tahunAjaranId,
      rataFormatif,
      rataSumatifHarian,
      nilaiSTS,
      nilaiSAS,
      nilaiAkhir,
      bobotDipakaiJson: bobot as unknown as Prisma.InputJsonValue,
    },
    update: {
      rataFormatif,
      rataSumatifHarian,
      nilaiSTS,
      nilaiSAS,
      nilaiAkhir,
      bobotDipakaiJson: bobot as unknown as Prisma.InputJsonValue,
    },
  });
}

export async function recalculateUnlockedByFilter(params: {
  tahunAjaranId: string;
  mapelId?: string | null;
  jenjang?: string | null;
}) {
  const tahun = await prisma.tahunAjaran.findUnique({
    where: { id: params.tahunAjaranId },
    select: { nilaiTerkunci: true },
  });
  if (!tahun || tahun.nilaiTerkunci) return 0;

  const existingRekap = await prisma.nilaiMapel.findMany({
    where: {
      tahunAjaranId: params.tahunAjaranId,
      ...(params.mapelId ? { mapelId: params.mapelId } : {}),
      ...(params.jenjang ? { mapel: { jenjang: params.jenjang } } : {}),
    },
    select: { siswaId: true, mapelId: true },
  });

  if (existingRekap.length === 0) return 0;

  await prisma.$transaction(async (tx) => {
    for (const row of existingRekap) {
      await recalculateNilaiMapelForStudent(tx, {
        siswaId: row.siswaId,
        mapelId: row.mapelId,
        tahunAjaranId: params.tahunAjaranId,
      });
    }
  });

  return existingRekap.length;
}
