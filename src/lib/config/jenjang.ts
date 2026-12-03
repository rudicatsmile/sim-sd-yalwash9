import { z } from "zod";
import { prisma } from "@/lib/db/prisma";

export interface JenjangItem {
  id: string;
  kode: string;
  nama: string;
  urutan: number;
  isAktif: boolean;
}

export type JenjangPresetKey = "SD" | "SMP" | "SMA";

export const JENJANG_PRESETS: Record<
  JenjangPresetKey,
  Array<{ kode: string; nama: string; urutan: number }>
> = {
  SD: [
    { kode: "1", nama: "Kelas 1", urutan: 1 },
    { kode: "2", nama: "Kelas 2", urutan: 2 },
    { kode: "3", nama: "Kelas 3", urutan: 3 },
    { kode: "4", nama: "Kelas 4", urutan: 4 },
    { kode: "5", nama: "Kelas 5", urutan: 5 },
    { kode: "6", nama: "Kelas 6", urutan: 6 },
  ],
  SMP: [
    { kode: "7", nama: "Kelas 7", urutan: 7 },
    { kode: "8", nama: "Kelas 8", urutan: 8 },
    { kode: "9", nama: "Kelas 9", urutan: 9 },
  ],
  SMA: [
    { kode: "X", nama: "Kelas X", urutan: 10 },
    { kode: "XI", nama: "Kelas XI", urutan: 11 },
    { kode: "XII", nama: "Kelas XII", urutan: 12 },
  ],
};

export const jenjangCreateSchema = z.object({
  kode: z
    .string()
    .trim()
    .min(1, "Kode jenjang wajib diisi.")
    .max(16, "Kode jenjang maksimal 16 karakter."),
  nama: z
    .string()
    .trim()
    .min(1, "Nama/label jenjang wajib diisi.")
    .max(64, "Nama jenjang maksimal 64 karakter."),
  urutan: z.coerce.number().int().min(0).max(999).default(0),
  isAktif: z.boolean().optional().default(true),
});

export const jenjangUpdateSchema = jenjangCreateSchema.partial();

let tableEnsured = false;

export async function ensureJenjangTableAndSeeded(): Promise<void> {
  if (!tableEnsured) {
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS \`Jenjang\` (
        \`id\` VARCHAR(191) NOT NULL,
        \`kode\` VARCHAR(16) NOT NULL,
        \`nama\` VARCHAR(64) NOT NULL,
        \`urutan\` INTEGER NOT NULL DEFAULT 0,
        \`isAktif\` BOOLEAN NOT NULL DEFAULT true,
        \`createdAt\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        \`updatedAt\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
        UNIQUE INDEX \`Jenjang_kode_key\`(\`kode\`),
        INDEX \`Jenjang_isAktif_urutan_idx\`(\`isAktif\`, \`urutan\`),
        PRIMARY KEY (\`id\`)
      ) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
    `);
    tableEnsured = true;
  }

  const existingCount = await prisma.jenjang.count();
  if (existingCount > 0) return;

  // Auto-sinkron dari jenjang yang sudah dipakai pada Kelas, Mapel, atau BobotNilai
  const [kelasRows, mapelRows, bobotRows] = await Promise.all([
    prisma.kelas.findMany({ select: { jenjang: true }, distinct: ["jenjang"] }),
    prisma.mataPelajaran.findMany({ select: { jenjang: true }, distinct: ["jenjang"] }),
    prisma.bobotNilaiConfig.findMany({
      where: { jenjang: { not: null } },
      select: { jenjang: true },
      distinct: ["jenjang"],
    }),
  ]);

  const codeSet = new Set<string>();
  for (const r of kelasRows) if (r.jenjang.trim()) codeSet.add(r.jenjang.trim());
  for (const r of mapelRows) if (r.jenjang.trim()) codeSet.add(r.jenjang.trim());
  for (const r of bobotRows) if (r.jenjang?.trim()) codeSet.add(r.jenjang.trim());

  const initialItems =
    codeSet.size > 0
      ? Array.from(codeSet)
          .sort((a, b) => a.localeCompare(b, "id", { numeric: true }))
          .map((kode, idx) => ({
            kode,
            nama: `Kelas ${kode}`,
            urutan: /^\d+$/.test(kode) ? Number(kode) : idx + 1,
            isAktif: true,
          }))
      : JENJANG_PRESETS.SD.map((p) => ({ ...p, isAktif: true }));

  await prisma.jenjang.createMany({
    data: initialItems,
    skipDuplicates: true,
  });
}

export async function getJenjangList(options?: {
  onlyActive?: boolean;
}): Promise<JenjangItem[]> {
  try {
    await ensureJenjangTableAndSeeded();
    const rows = await prisma.jenjang.findMany({
      where: options?.onlyActive ? { isAktif: true } : undefined,
      orderBy: [{ urutan: "asc" }, { kode: "asc" }],
      select: {
        id: true,
        kode: true,
        nama: true,
        urutan: true,
        isAktif: true,
      },
    });
    return rows;
  } catch {
    return JENJANG_PRESETS.SD.map((p) => ({
      id: `default-${p.kode}`,
      ...p,
      isAktif: true,
    }));
  }
}

export async function isValidJenjangKode(kode: string): Promise<boolean> {
  const clean = kode.trim();
  if (!clean) return false;
  await ensureJenjangTableAndSeeded();
  const found = await prisma.jenjang.findUnique({
    where: { kode: clean },
    select: { id: true, isAktif: true },
  });
  return Boolean(found && found.isAktif);
}
