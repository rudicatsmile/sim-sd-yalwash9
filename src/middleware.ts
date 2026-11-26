import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/auth/session";
import type { Peran } from "@prisma/client";

const ROLE_HOME: Record<Peran, string> = {
  SUPER_ADMIN: "/super-admin",
  TU_UMUM: "/tu-umum",
  TU_KEUANGAN: "/tu-keuangan",
  GURU_KELAS: "/guru-kelas",
  GURU_BIDANG: "/guru-bidang",
  TIM_KEAGAMAAN: "/keagamaan",
  ORANG_TUA: "/orang-tua",
};

const ROUTE_PREFIX_ROLE: Array<{ prefix: string; role: Peran }> = [
  { prefix: "/super-admin", role: "SUPER_ADMIN" },
  { prefix: "/tu-umum", role: "TU_UMUM" },
  { prefix: "/tu-keuangan", role: "TU_KEUANGAN" },
  { prefix: "/guru-kelas", role: "GURU_KELAS" },
  { prefix: "/guru-bidang", role: "GURU_BIDANG" },
  { prefix: "/keagamaan", role: "TIM_KEAGAMAAN" },
  { prefix: "/orang-tua", role: "ORANG_TUA" },
];

function buildRedirect(req: NextRequest, pathname: string, nextParam?: string) {
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host") || req.nextUrl.host;
  const proto = req.headers.get("x-forwarded-proto") || req.nextUrl.protocol.replace(":", "") || "http";
  const search = nextParam ? `?next=${encodeURIComponent(nextParam)}` : "";
  return NextResponse.redirect(new URL(`${pathname}${search}`, `${proto}://${host}`));
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/favicon.ico") ||
    pathname.startsWith("/api/auth/login") ||
    pathname.startsWith("/api/auth/logout") ||
    pathname.startsWith("/api/health")
  ) {
    return NextResponse.next();
  }

  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = await verifySessionToken(token);

  if (pathname === "/login") {
    if (session) {
      return buildRedirect(req, ROLE_HOME[session.peran]);
    }
    return NextResponse.next();
  }

  if (pathname === "/") {
    if (!session) {
      return buildRedirect(req, "/login");
    }
    return buildRedirect(req, ROLE_HOME[session.peran]);
  }

  if (pathname.startsWith("/api/")) {
    if (!session) {
      return NextResponse.json(
        { error: "Autentikasi diperlukan." },
        { status: 401 }
      );
    }
    return NextResponse.next();
  }

  const matched = ROUTE_PREFIX_ROLE.find((r) => pathname.startsWith(r.prefix));
  if (matched) {
    if (!session) {
      return buildRedirect(req, "/login", pathname);
    }
    // SUPER_ADMIN dapat membuka seluruh rute modul untuk memantau semua fitur
    if (session.peran !== "SUPER_ADMIN" && session.peran !== matched.role) {
      return buildRedirect(req, ROLE_HOME[session.peran]);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
