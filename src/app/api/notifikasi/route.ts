import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireApiAuth } from "@/lib/rbac/guard";

export async function GET(req: NextRequest) {
  const auth = await requireApiAuth(req, ["TU_UMUM", "GURU_KELAS", "GURU_BIDANG", "SUPER_ADMIN"]);
  if ("error" in auth) return auth.error;

  const tugasId = req.nextUrl.searchParams.get("tugasId");
  const status = req.nextUrl.searchParams.get("status");

  const list = await prisma.notifikasi.findMany({
    where: {
      ...(tugasId ? { tugasId } : {}),
      ...(status
        ? { status: status as "MENUNGGU" | "TERKIRIM" | "GAGAL" | "DIABAIKAN_TANPA_IZIN" }
        : {}),
      ...(auth.user.peran !== "TU_UMUM" && auth.user.peran !== "SUPER_ADMIN"
        ? { tugas: { pembuatId: auth.user.id } }
        : {}),
    },
    include: {
      tugas: { select: { id: true, judul: true } },
      siswa: { select: { id: true, nama: true } },
      penerimaUser: { select: { id: true, nama: true } },
    },
    orderBy: [{ createdAt: "desc" }],
    take: 100,
  });

  return NextResponse.json({ data: list });
}
