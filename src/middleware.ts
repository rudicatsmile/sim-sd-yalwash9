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
  const appUrl = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "");
  const search = nextParam ? `?next=${encodeURIComponent(nextParam)}` : "";

  if (appUrl) {
    return NextResponse.redirect(new URL(`${pathname}${search}`, appUrl));
  }

  const url = req.nextUrl.clone();
  url.pathname = pathname;
  if (nextParam) {
    url.searchParams.set("next", nextParam);
  } else {
    url.searchParams.delete("next");
  }
  return NextResponse.redirect(url);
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
