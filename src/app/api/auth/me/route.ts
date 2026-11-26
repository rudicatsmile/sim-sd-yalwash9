import { NextResponse, type NextRequest } from "next/server";
import { requireApiAuth } from "@/lib/rbac/guard";

export async function GET(req: NextRequest) {
  const auth = await requireApiAuth(req);
  if ("error" in auth) return auth.error;
  return NextResponse.json({ user: auth.user });
}
