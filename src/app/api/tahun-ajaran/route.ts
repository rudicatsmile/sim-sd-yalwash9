import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireApiAuth } from "@/lib/rbac/guard";
import { tahunAjaranSchema } from "@/lib/validators/fase1";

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

  const list = await prisma.tahunAjaran.findMany({
    orderBy: [{ isAktif: "desc" }, { nama: "desc" }],
  });
  return NextResponse.json({ data: list });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiAuth(req, ["TU_UMUM"]);
  if ("error" in auth) return auth.error;

  const body = await req.json().catch(() => null);
  const parsed = tahunAjaranSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Data tahun ajaran tidak valid." },
      { status: 400 }
    );
  }

  const exists = await prisma.tahunAjaran.findUnique({
    where: {
      nama_semester: { nama: parsed.data.nama, semester: parsed.data.semester },
    },
  });
  if (exists) {
    return NextResponse.json(
      { error: "Tahun ajaran dan semester tersebut sudah terdaftar." },
      { status: 409 }
    );
  }

  const created = await prisma.$transaction(async (tx) => {
    if (parsed.data.isAktif) {
      await tx.tahunAjaran.updateMany({ data: { isAktif: false } });
    }
    return tx.tahunAjaran.create({ data: parsed.data });
  });

  return NextResponse.json({ data: created }, { status: 201 });
}
