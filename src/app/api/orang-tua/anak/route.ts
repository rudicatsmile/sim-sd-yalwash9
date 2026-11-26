import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireApiAuth } from "@/lib/rbac/guard";

export async function GET(req: NextRequest) {
  const auth = await requireApiAuth(req, ["ORANG_TUA"]);
  if ("error" in auth) return auth.error;

  const relasi = await prisma.relasiWaliSiswa.findMany({
    where: { userId: auth.user.id },
    include: {
      siswa: {
        select: {
          id: true,
          nis: true,
          nisn: true,
          nama: true,
          kelasId: true,
          kelas: { select: { id: true, nama: true, jenjang: true } },
        },
      },
    },
    orderBy: [{ siswa: { nama: "asc" } }],
  });

  return NextResponse.json({
    data: relasi.map((r) => ({ ...r.siswa, hubungan: r.hubungan })),
  });
}
