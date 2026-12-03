import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireApiAuth } from "@/lib/rbac/guard";
import { verifyTeacherClassSubjectScope } from "@/lib/rbac/teacher-scope";

export async function GET(req: NextRequest) {
  const auth = await requireApiAuth(req, ["GURU_BIDANG", "GURU_KELAS", "TU_UMUM", "SUPER_ADMIN"]);
  if ("error" in auth) return auth.error;

  const kelasId = req.nextUrl.searchParams.get("kelasId");
  const mapelId = req.nextUrl.searchParams.get("mapelId");

  if (auth.user.peran === "GURU_BIDANG") {
    if (!kelasId || !mapelId) {
      return NextResponse.json({ error: "kelasId dan mapelId wajib diisi." }, { status: 400 });
    }
    const scope = await verifyTeacherClassSubjectScope({ user: auth.user, kelasId, mapelId });
    if (!scope.allowed) {
      return NextResponse.json({ error: scope.reason }, { status: 403 });
    }
  } else if (auth.user.peran === "GURU_KELAS" && kelasId) {
    const scope = await verifyTeacherClassSubjectScope({ user: auth.user, kelasId });
    if (!scope.allowed) {
      return NextResponse.json({ error: scope.reason }, { status: 403 });
    }
  }

  const siswaWhere = {
    ...(kelasId ? { kelasId } : {}),
    ...(auth.user.peran === "GURU_KELAS" ? { kelas: { waliKelasId: auth.user.id } } : {}),
  };

  const list = await prisma.nilaiMapel.findMany({
    where: {
      ...(Object.keys(siswaWhere).length > 0 ? { siswa: siswaWhere } : {}),
      ...(mapelId ? { mapelId } : {}),
    },
    include: {
      siswa: { select: { id: true, nis: true, nama: true, kelas: { select: { nama: true } } } },
      mapel: { select: { id: true, kode: true, nama: true } },
      tahunAjaran: { select: { id: true, nama: true, semester: true, nilaiTerkunci: true } },
    },
    orderBy: [{ siswa: { nama: "asc" } }],
  });

  return NextResponse.json({
    data: list.map((r) => ({
      ...r,
      rataFormatif: r.rataFormatif !== null ? Number(r.rataFormatif) : null,
      rataSumatifHarian: r.rataSumatifHarian !== null ? Number(r.rataSumatifHarian) : null,
      nilaiSTS: r.nilaiSTS !== null ? Number(r.nilaiSTS) : null,
      nilaiSAS: r.nilaiSAS !== null ? Number(r.nilaiSAS) : null,
      nilaiAkhir: Number(r.nilaiAkhir),
    })),
  });
}
