import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireApiAuth } from "@/lib/rbac/guard";

export async function GET(req: NextRequest) {
  const auth = await requireApiAuth(req, ["SUPER_ADMIN"]);
  if ("error" in auth) return auth.error;

  const entitas = req.nextUrl.searchParams.get("entitas")?.trim();
  const aksi = req.nextUrl.searchParams.get("aksi")?.trim();
  const userId = req.nextUrl.searchParams.get("userId")?.trim();
  const limitRaw = Number(req.nextUrl.searchParams.get("limit") ?? 100);
  const take = Number.isFinite(limitRaw) ? Math.min(Math.max(1, limitRaw), 250) : 100;

  const logs = await prisma.auditLog.findMany({
    where: {
      ...(entitas ? { entitas } : {}),
      ...(aksi ? { aksi } : {}),
      ...(userId ? { userId } : {}),
    },
    include: {
      user: { select: { id: true, username: true, nama: true, peran: true } },
    },
    orderBy: [{ waktu: "desc" }],
    take,
  });

  return NextResponse.json({ data: logs });
}
