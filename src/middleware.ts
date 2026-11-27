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
  const search = nextParam ? `?next=${encodeURIComponent(nextParam)}` : "";

  // 1. Cek konfigurasi domain dari environment
  let baseUrl = process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/$/, "");

  // Abaikan jika masih bernilai localhost
  if (baseUrl && (baseUrl.includes("localhost") || baseUrl.includes("127.0.0.1"))) {
    baseUrl = undefined;
  }

  // 2. Deteksi dari header reverse proxy Apache cPanel
  if (!baseUrl) {
    const rawHost =
      req.headers.get("x-forwarded-host") ||
      req.headers.get("x-original-host") ||
      req.headers.get("host") ||
      "";

    // PENTING: Bersihkan port internal (misal :3000, :3001) agar browser tidak diarahkan ke port yang diblokir firewall
    const cleanHost = rawHost.split(":")[0].trim();

    if (cleanHost && !cleanHost.startsWith("localhost") && !cleanHost.startsWith("127.0.0.1")) {
      baseUrl = `https://${cleanHost}`;
    }
  }

  // 3. Fallback domain production sekolah (selalu HTTPS dan tanpa port internal)
  if (!baseUrl) {
    baseUrl =
      process.env.NODE_ENV === "production"
        ? "https://portal-sd.yalwash9.org"
        : "http://localhost:3000";
  }

  return NextResponse.redirect(new URL(`${pathname}${search}`, baseUrl));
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
