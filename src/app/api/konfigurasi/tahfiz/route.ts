import { NextResponse, type NextRequest } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { requireApiAuth } from "@/lib/rbac/guard";
import { getKriteriaTahfiz } from "@/lib/calculators/tahfiz";
import {
  kriteriaSalihaConfigSchema,
  kriteriaTakhossusConfigSchema,
} from "@/lib/validators/fase4";
import { writeAuditLog } from "@/lib/audit/audit";

export async function GET(req: NextRequest) {
  const auth = await requireApiAuth(req, ["TIM_KEAGAMAAN", "TU_UMUM", "SUPER_ADMIN"]);
  if ("error" in auth) return auth.error;

  const [saliha, takhossus] = await Promise.all([
    getKriteriaTahfiz("SALIHA"),
    getKriteriaTahfiz("TAKHOSSUS"),
  ]);

  return NextResponse.json({ data: { SALIHA: saliha, TAKHOSSUS: takhossus } });
}

export async function PUT(req: NextRequest) {
  const auth = await requireApiAuth(req, ["TU_UMUM", "SUPER_ADMIN"]);
  if ("error" in auth) return auth.error;

  const body = await req.json().catch(() => null);
  const program = body?.program;

  if (program === "SALIHA") {
    const parsed = kriteriaSalihaConfigSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Kriteria Saliha tidak valid." },
        { status: 400 }
      );
    }

    const bobotJson = {
      bobotTajwid: parsed.data.bobotTajwid,
      bobotTahfiz: parsed.data.bobotTahfiz,
      bobotFashohah: parsed.data.bobotFashohah,
      bobotKelancaran: parsed.data.bobotKelancaran,
    };

    const existing = await prisma.kriteriaTahfizConfig.findUnique({
      where: { program: "SALIHA" },
    });

    const saved = await prisma.kriteriaTahfizConfig.upsert({
      where: { program: "SALIHA" },
      create: {
        program: "SALIHA",
        bobotKomponenJson: bobotJson as Prisma.InputJsonValue,
        nilaiMinimumLulus: parsed.data.nilaiMinimumLulus,
        batasMinimumPerKomponen: parsed.data.batasMinimumPerKomponen ?? null,
        updatedById: auth.user.id,
      },
      update: {
        bobotKomponenJson: bobotJson as Prisma.InputJsonValue,
        nilaiMinimumLulus: parsed.data.nilaiMinimumLulus,
        batasMinimumPerKomponen: parsed.data.batasMinimumPerKomponen ?? null,
        updatedById: auth.user.id,
      },
    });

    await writeAuditLog({
      userId: auth.user.id,
      aksi: existing ? "UPDATE" : "CREATE",
      entitas: "KriteriaTahfizConfig",
      entitasId: saved.id,
      nilaiSebelum: existing ?? undefined,
      nilaiSesudah: saved,
    });

    return NextResponse.json({ data: await getKriteriaTahfiz("SALIHA") });
  }

  if (program === "TAKHOSSUS") {
    const parsed = kriteriaTakhossusConfigSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Kriteria Takhossus tidak valid." },
        { status: 400 }
      );
    }

    const bobotJson = {
      bobotHafalanSurat: parsed.data.bobotHafalanSurat,
      bobotHafalanDoa: parsed.data.bobotHafalanDoa,
      bobotMateriTakhossus: parsed.data.bobotMateriTakhossus,
    };

    const existing = await prisma.kriteriaTahfizConfig.findUnique({
      where: { program: "TAKHOSSUS" },
    });

    const saved = await prisma.kriteriaTahfizConfig.upsert({
      where: { program: "TAKHOSSUS" },
      create: {
        program: "TAKHOSSUS",
        bobotKomponenJson: bobotJson as Prisma.InputJsonValue,
        nilaiMinimumLulus: parsed.data.nilaiMinimumLulus,
        batasMinimumPerKomponen: parsed.data.batasMinimumPerKomponen ?? null,
        updatedById: auth.user.id,
      },
      update: {
        bobotKomponenJson: bobotJson as Prisma.InputJsonValue,
        nilaiMinimumLulus: parsed.data.nilaiMinimumLulus,
        batasMinimumPerKomponen: parsed.data.batasMinimumPerKomponen ?? null,
        updatedById: auth.user.id,
      },
    });

    await writeAuditLog({
      userId: auth.user.id,
      aksi: existing ? "UPDATE" : "CREATE",
      entitas: "KriteriaTahfizConfig",
      entitasId: saved.id,
      nilaiSebelum: existing ?? undefined,
      nilaiSesudah: saved,
    });

    return NextResponse.json({ data: await getKriteriaTahfiz("TAKHOSSUS") });
  }

  return NextResponse.json(
    { error: "Program harus SALIHA atau TAKHOSSUS." },
    { status: 400 }
  );
}
