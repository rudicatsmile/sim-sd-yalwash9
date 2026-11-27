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

const PRODUCTION_ORIGIN = "https://portal-sd.yalwash9.org";

function buildRedirect(req: NextRequest, pathname: string, nextParam?: string) {
  const search = nextParam ? `?next=${encodeURIComponent(nextParam)}` : "";

  // SELALU gunakan origin resmi sekolah portal-sd.yalwash9.org
  // Jika client mengakses dari domain lain yang sah melalui proxy, gunakan domain tersebut
  let origin = PRODUCTION_ORIGIN;
  const rawHost =
    req.headers.get("x-forwarded-host") ||
    req.headers.get("x-original-host") ||
    req.headers.get("host") ||
    "";
  const cleanHost = rawHost.split(":")[0].trim();
  if (
    cleanHost &&
    cleanHost !== "localhost" &&
    cleanHost !== "127.0.0.1" &&
    !cleanHost.startsWith("127.") &&
    !cleanHost.startsWith("192.168.")
  ) {
    origin = `https://${cleanHost}`;
  }

  return NextResponse.redirect(new URL(`${pathname}${search}`, origin));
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
    // Jika ada parameter next atau penanda sesi berakhir, jangan auto-redirect ke dashboard
    const hasNext = req.nextUrl.searchParams.has("next");
    if (session && !hasNext) {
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
