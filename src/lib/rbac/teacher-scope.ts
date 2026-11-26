import type { AuthUser } from "@/lib/rbac/guard";
import { prisma } from "@/lib/db/prisma";

/**
 * Memastikan Guru Kelas hanya mengelola kelas perwaliannya, dan
 * Guru Bidang hanya mengelola kombinasi (kelasId, mapelId) pada JadwalMapel-nya.
 */
export async function verifyTeacherClassSubjectScope(params: {
  user: AuthUser;
  kelasId: string;
  mapelId?: string;
}): Promise<{ allowed: boolean; reason?: string }> {
  const { user, kelasId, mapelId } = params;

  if (user.peran === "GURU_KELAS") {
    const kelas = await prisma.kelas.findUnique({
      where: { id: kelasId },
      select: { waliKelasId: true },
    });
    if (!kelas || kelas.waliKelasId !== user.id) {
      return {
        allowed: false,
        reason: "Anda bukan wali kelas untuk kelas yang dipilih.",
      };
    }
    return { allowed: true };
  }

  if (user.peran === "GURU_BIDANG") {
    if (!mapelId) {
      return {
        allowed: false,
        reason: "Mata pelajaran wajib ditentukan untuk Guru Bidang.",
      };
    }
    const jadwal = await prisma.jadwalMapel.findFirst({
      where: {
        guruId: user.id,
        kelasId,
        mapelId,
      },
      select: { id: true },
    });
    if (!jadwal) {
      return {
        allowed: false,
        reason: "Anda tidak ditugaskan mengajar mata pelajaran ini pada kelas tersebut.",
      };
    }
    return { allowed: true };
  }

  return { allowed: false, reason: "Peran Anda tidak berwenang pada modul guru." };
}

export async function getTeacherAssignedKelasAndMapel(user: AuthUser) {
  if (user.peran === "SUPER_ADMIN") {
    const [kelasList, mapelList, jadwalList] = await Promise.all([
      prisma.kelas.findMany({
        include: { tahunAjaran: true, _count: { select: { siswa: true } } },
        orderBy: [{ nama: "asc" }],
      }),
      prisma.mataPelajaran.findMany({ orderBy: [{ nama: "asc" }] }),
      prisma.jadwalMapel.findMany({
        include: {
          kelas: { include: { tahunAjaran: true, _count: { select: { siswa: true } } } },
          mapel: true,
        },
        orderBy: [{ hari: "asc" }, { jamMulai: "asc" }],
      }),
    ]);
    return { kelasList, mapelList, jadwalList };
  }

  if (user.peran === "GURU_KELAS") {
    const kelasList = await prisma.kelas.findMany({
      where: { waliKelasId: user.id },
      include: {
        tahunAjaran: true,
        _count: { select: { siswa: true } },
      },
      orderBy: [{ nama: "asc" }],
    });
    const jenjangs = Array.from(new Set(kelasList.map((k) => k.jenjang)));
    const mapelList = await prisma.mataPelajaran.findMany({
      where: jenjangs.length > 0 ? { jenjang: { in: jenjangs } } : undefined,
      orderBy: [{ nama: "asc" }],
    });
    return { kelasList, mapelList, jadwalList: [] };
  }

  if (user.peran === "GURU_BIDANG") {
    const jadwalList = await prisma.jadwalMapel.findMany({
      where: { guruId: user.id },
      include: {
        kelas: {
          include: {
            tahunAjaran: true,
            _count: { select: { siswa: true } },
          },
        },
        mapel: true,
      },
      orderBy: [{ hari: "asc" }, { jamMulai: "asc" }],
    });
    const kelasMap = new Map(jadwalList.map((j) => [j.kelas.id, j.kelas]));
    const mapelMap = new Map(jadwalList.map((j) => [j.mapel.id, j.mapel]));
    return {
      kelasList: Array.from(kelasMap.values()),
      mapelList: Array.from(mapelMap.values()),
      jadwalList,
    };
  }

  return { kelasList: [], mapelList: [], jadwalList: [] };
}
