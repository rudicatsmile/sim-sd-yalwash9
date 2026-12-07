import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireApiAuth } from "@/lib/rbac/guard";
import { kelasSchema } from "@/lib/validators/fase1";
import {
  getJenjangList,
  isValidJenjangKode,
  syncDefaultKelasForActiveJenjang,
} from "@/lib/config/jenjang";
import { filterAndMapActiveKelas } from "@/lib/config/kelas-label";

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

  const tahunAjaranId = req.nextUrl.searchParams.get("tahunAjaranId");
  const mineOnly = req.nextUrl.searchParams.get("mine") === "true";
  const activeJenjangOnly = req.nextUrl.searchParams.get("activeJenjangOnly") === "true";
  const activeTahunOnly = req.nextUrl.searchParams.get("activeTahunOnly") === "true";
  const sync = req.nextUrl.searchParams.get("sync") === "true";

  if (sync) {
    await syncDefaultKelasForActiveJenjang();
  }

  const list = await prisma.kelas.findMany({
    where: {
      ...(tahunAjaranId ? { tahunAjaranId } : activeTahunOnly ? { tahunAjaran: { isAktif: true } } : {}),
      ...(mineOnly && auth.user.peran === "GURU_KELAS"
        ? { waliKelasId: auth.user.id }
        : {}),
    },
    include: {
      tahunAjaran: { select: { id: true, nama: true, semester: true, isAktif: true } },
      waliKelas: { select: { id: true, nama: true, username: true } },
      _count: { select: { siswa: true } },
    },
    orderBy: [{ jenjang: "asc" }, { nama: "asc" }],
  });

  if (activeJenjangOnly) {
    const activeJenjangs = await getJenjangList({ onlyActive: true });
    return NextResponse.json({ data: filterAndMapActiveKelas(list, activeJenjangs) });
  }

  return NextResponse.json({ data: list });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiAuth(req, ["TU_UMUM"]);
  if ("error" in auth) return auth.error;

  const body = await req.json().catch(() => null);
  const parsed = kelasSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Data kelas tidak valid." },
      { status: 400 }
    );
  }

  if (!(await isValidJenjangKode(parsed.data.jenjang))) {
    return NextResponse.json(
      { error: "Jenjang tidak terdaftar atau sedang nonaktif pada Master Data Jenjang." },
      { status: 400 }
    );
  }

  if (parsed.data.waliKelasId) {
    const wali = await prisma.user.findUnique({
      where: { id: parsed.data.waliKelasId },
      select: { peran: true, statusAktif: true },
    });
    if (!wali || wali.peran !== "GURU_KELAS" || !wali.statusAktif) {
      return NextResponse.json(
        { error: "Wali kelas harus berupa akun Guru Kelas yang aktif." },
        { status: 400 }
      );
    }
  }

  const duplicate = await prisma.kelas.findUnique({
    where: {
      nama_tahunAjaranId: {
        nama: parsed.data.nama,
        tahunAjaranId: parsed.data.tahunAjaranId,
      },
    },
  });
  if (duplicate) {
    return NextResponse.json(
      { error: "Nama kelas sudah ada pada tahun ajaran tersebut." },
      { status: 409 }
    );
  }

  const created = await prisma.kelas.create({
    data: {
      nama: parsed.data.nama,
      jenjang: parsed.data.jenjang,
      tahunAjaranId: parsed.data.tahunAjaranId,
      waliKelasId: parsed.data.waliKelasId || null,
    },
    include: {
      tahunAjaran: { select: { id: true, nama: true, semester: true } },
      waliKelas: { select: { id: true, nama: true } },
    },
  });

  return NextResponse.json({ data: created }, { status: 201 });
}
