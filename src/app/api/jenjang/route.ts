import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireApiAuth } from "@/lib/rbac/guard";
import {
  ensureJenjangTableAndSeeded,
  JENJANG_PRESETS,
  jenjangCreateSchema,
  syncDefaultKelasForActiveJenjang,
  type JenjangPresetKey,
} from "@/lib/config/jenjang";
import { writeAuditLog } from "@/lib/audit/audit";

export async function GET(req: NextRequest) {
  const auth = await requireApiAuth(req, [
    "SUPER_ADMIN",
    "TU_UMUM",
    "TU_KEUANGAN",
    "GURU_KELAS",
    "GURU_BIDANG",
    "TIM_KEAGAMAAN",
  ]);
  if ("error" in auth) return auth.error;

  await ensureJenjangTableAndSeeded();
  const activeOnly = req.nextUrl.searchParams.get("active") === "true";

  const [rows, kelasGroups, mapelGroups, bobotGroups] = await Promise.all([
    prisma.jenjang.findMany({
      where: activeOnly ? { isAktif: true } : undefined,
      orderBy: [{ urutan: "asc" }, { kode: "asc" }],
    }),
    prisma.kelas.groupBy({ by: ["jenjang"], _count: { _all: true } }),
    prisma.mataPelajaran.groupBy({ by: ["jenjang"], _count: { _all: true } }),
    prisma.bobotNilaiConfig.groupBy({
      by: ["jenjang"],
      where: { jenjang: { not: null } },
      _count: { _all: true },
    }),
  ]);

  const kelasMap = new Map(kelasGroups.map((g) => [g.jenjang, g._count._all]));
  const mapelMap = new Map(mapelGroups.map((g) => [g.jenjang, g._count._all]));
  const bobotMap = new Map(
    bobotGroups.filter((g) => g.jenjang).map((g) => [g.jenjang as string, g._count._all])
  );

  const data = rows.map((r) => ({
    ...r,
    kelasCount: kelasMap.get(r.kode) ?? 0,
    mapelCount: mapelMap.get(r.kode) ?? 0,
    bobotCount: bobotMap.get(r.kode) ?? 0,
  }));

  return NextResponse.json({ data });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiAuth(req, ["TU_UMUM"]);
  if ("error" in auth) return auth.error;

  await ensureJenjangTableAndSeeded();
  const body = await req.json().catch(() => null);

  if (body && typeof body.preset === "string") {
    const presetKey = body.preset.toUpperCase() as JenjangPresetKey;
    const presetItems = JENJANG_PRESETS[presetKey];
    if (!presetItems) {
      return NextResponse.json(
        { error: "Preset jenjang tidak dikenal (gunakan SD, SMP, atau SMA)." },
        { status: 400 }
      );
    }

    await prisma.jenjang.createMany({
      data: presetItems.map((p) => ({ ...p, isAktif: true })),
      skipDuplicates: true,
    });
    await prisma.jenjang.updateMany({
      where: { kode: { in: presetItems.map((p) => p.kode) } },
      data: { isAktif: true },
    });
    await syncDefaultKelasForActiveJenjang();

    await writeAuditLog({
      userId: auth.user.id,
      aksi: "CREATE",
      entitas: "Jenjang",
      entitasId: `PRESET_${presetKey}`,
      nilaiSesudah: { preset: presetKey, kodes: presetItems.map((p) => p.kode) },
    });

    const all = await prisma.jenjang.findMany({
      orderBy: [{ urutan: "asc" }, { kode: "asc" }],
    });
    return NextResponse.json({ data: all }, { status: 201 });
  }

  const parsed = jenjangCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Data jenjang tidak valid." },
      { status: 400 }
    );
  }

  const existing = await prisma.jenjang.findUnique({ where: { kode: parsed.data.kode } });
  if (existing) {
    return NextResponse.json(
      { error: `Kode jenjang "${parsed.data.kode}" sudah ada di master data.` },
      { status: 409 }
    );
  }

  const created = await prisma.jenjang.create({
    data: {
      kode: parsed.data.kode,
      nama: parsed.data.nama,
      urutan: parsed.data.urutan,
      isAktif: parsed.data.isAktif,
    },
  });

  if (created.isAktif) {
    await syncDefaultKelasForActiveJenjang();
  }

  await writeAuditLog({
    userId: auth.user.id,
    aksi: "CREATE",
    entitas: "Jenjang",
    entitasId: created.id,
    nilaiSesudah: created,
  });

  return NextResponse.json({ data: created }, { status: 201 });
}
