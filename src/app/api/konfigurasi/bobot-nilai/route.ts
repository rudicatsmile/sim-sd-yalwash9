import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireApiAuth } from "@/lib/rbac/guard";
import { bobotConfigSchema } from "@/lib/validators/fase3";
import { recalculateUnlockedByFilter } from "@/lib/calculators/nilai";
import { writeAuditLog } from "@/lib/audit/audit";
import { isValidJenjangKode } from "@/lib/config/jenjang";

export async function GET(req: NextRequest) {
  const auth = await requireApiAuth(req, ["TU_UMUM", "GURU_BIDANG", "GURU_KELAS", "SUPER_ADMIN"]);
  if ("error" in auth) return auth.error;

  const list = await prisma.bobotNilaiConfig.findMany({
    include: {
      tahunAjaran: { select: { id: true, nama: true, semester: true, isAktif: true, nilaiTerkunci: true } },
      mapel: { select: { id: true, kode: true, nama: true, jenjang: true } },
    },
    orderBy: [{ updatedAt: "desc" }],
  });

  return NextResponse.json({ data: list });
}

export async function PUT(req: NextRequest) {
  const auth = await requireApiAuth(req, ["TU_UMUM", "SUPER_ADMIN"]);
  if ("error" in auth) return auth.error;

  const body = await req.json().catch(() => null);
  const parsed = bobotConfigSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Konfigurasi bobot nilai tidak valid." },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const jenjang = data.jenjang?.trim() || null;
  const mapelId = data.mapelId?.trim() || null;

  if (jenjang && !(await isValidJenjangKode(jenjang))) {
    return NextResponse.json(
      { error: "Jenjang tidak terdaftar atau sedang nonaktif pada Master Data Jenjang." },
      { status: 400 }
    );
  }

  const existing = await prisma.bobotNilaiConfig.findFirst({
    where: {
      tahunAjaranId: data.tahunAjaranId,
      jenjang,
      mapelId,
    },
  });

  const saved = existing
    ? await prisma.bobotNilaiConfig.update({
        where: { id: existing.id },
        data: {
          bobotFormatif: data.bobotFormatif,
          bobotSumatifHarian: data.bobotSumatifHarian,
          bobotSTS: data.bobotSTS,
          bobotSAS: data.bobotSAS,
          modeKomponenKosong: data.modeKomponenKosong,
          updatedById: auth.user.id,
        },
      })
    : await prisma.bobotNilaiConfig.create({
        data: {
          tahunAjaranId: data.tahunAjaranId,
          jenjang,
          mapelId,
          bobotFormatif: data.bobotFormatif,
          bobotSumatifHarian: data.bobotSumatifHarian,
          bobotSTS: data.bobotSTS,
          bobotSAS: data.bobotSAS,
          modeKomponenKosong: data.modeKomponenKosong,
          updatedById: auth.user.id,
        },
      });

  await writeAuditLog({
    userId: auth.user.id,
    aksi: existing ? "UPDATE" : "CREATE",
    entitas: "BobotNilaiConfig",
    entitasId: saved.id,
    nilaiSebelum: existing ?? undefined,
    nilaiSesudah: saved,
  });

  // Hitung ulang hanya jika periode belum dikunci (FR-NL-05)
  const recalculatedCount = await recalculateUnlockedByFilter({
    tahunAjaranId: data.tahunAjaranId,
    jenjang,
    mapelId,
  });

  return NextResponse.json({ data: saved, recalculatedCount });
}
