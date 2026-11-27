import { NextResponse, type NextRequest } from "next/server";

export function middleware(req: NextRequest) {
  const res = NextResponse.next();

  // Pastikan proxy LiteSpeed / cPanel tidak meng-cache respons dinamis atau redirect sesi
  res.headers.set("x-middleware-cache", "no-cache");

  if (!req.nextUrl.pathname.startsWith("/_next/static")) {
    res.headers.set(
      "Cache-Control",
      "private, no-cache, no-store, max-age=0, must-revalidate"
    );
  }

  return res;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
