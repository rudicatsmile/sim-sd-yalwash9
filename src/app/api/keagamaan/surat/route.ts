import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireApiAuth } from "@/lib/rbac/guard";

export async function GET(req: NextRequest) {
  const auth = await requireApiAuth(req, ["TIM_KEAGAMAAN", "ORANG_TUA", "TU_UMUM", "SUPER_ADMIN"]);
  if ("error" in auth) return auth.error;

  const list = await prisma.referensiSurat.findMany({
    orderBy: [{ nomorSurat: "asc" }],
  });

  return NextResponse.json({ data: list });
}
