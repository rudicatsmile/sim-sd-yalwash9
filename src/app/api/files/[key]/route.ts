import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireApiAuth } from "@/lib/rbac/guard";
import { getFileStorage } from "@/lib/storage/storage";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ key: string }> }
) {
  const auth = await requireApiAuth(req);
  if ("error" in auth) return auth.error;

  const { key } = await context.params;
  const tugas = await prisma.tugas.findFirst({
    where: { mediaKey: key },
    select: {
      kelasId: true,
      mapelId: true,
      mediaName: true,
      mediaMime: true,
      kelas: { select: { waliKelasId: true } },
    },
  });

  if (!tugas) {
    return NextResponse.json({ error: "Berkas tidak ditemukan." }, { status: 404 });
  }

  const { user } = auth;
  let allowed = false;
  if (user.peran === "TU_UMUM" || user.peran === "SUPER_ADMIN") {
    allowed = true;
  } else if (user.peran === "GURU_KELAS" && tugas.kelas.waliKelasId === user.id) {
    allowed = true;
  } else if (user.peran === "GURU_BIDANG") {
    const j = await prisma.jadwalMapel.findFirst({
      where: { guruId: user.id, kelasId: tugas.kelasId, mapelId: tugas.mapelId },
      select: { id: true },
    });
    allowed = Boolean(j);
  } else if (user.peran === "ORANG_TUA") {
    const rel = await prisma.relasiWaliSiswa.findFirst({
      where: { userId: user.id, siswa: { kelasId: tugas.kelasId } },
      select: { id: true },
    });
    allowed = Boolean(rel);
  }

  if (!allowed) {
    return NextResponse.json({ error: "Anda tidak berhak mengunduh berkas ini." }, { status: 403 });
  }

  const bytes = await getFileStorage().read(key);
  if (!bytes) {
    return NextResponse.json({ error: "Berkas fisik tidak ditemukan." }, { status: 404 });
  }

  return new NextResponse(new Uint8Array(bytes), {
    status: 200,
    headers: {
      "Content-Type": tugas.mediaMime || "application/octet-stream",
      "Content-Disposition": `inline; filename="${encodeURIComponent(tugas.mediaName || key)}"`,
    },
  });
}
