import { NextResponse, type NextRequest } from "next/server";
import { getSessionCookieOptions, isRequestHttps } from "@/lib/auth/session";
import { verifyCsrfOrigin } from "@/lib/auth/csrf";

export async function POST(req: NextRequest) {
  if (!verifyCsrfOrigin(req)) {
    return NextResponse.json(
      { error: "Permintaan ditolak oleh proteksi CSRF." },
      { status: 403 }
    );
  }
  const res = NextResponse.json({ ok: true });
  const cookieOpts = getSessionCookieOptions(isRequestHttps(req));
  res.cookies.set(cookieOpts.name, "", {
    ...cookieOpts,
    maxAge: 0,
  });
  return res;
}
