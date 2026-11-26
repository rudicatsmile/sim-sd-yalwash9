import type { NextRequest } from "next/server";

/**
 * Validasi CSRF untuk permintaan mutasi berbasis cookie dengan memverifikasi
 * header Origin/Referer terhadap Host permintaan.
 */
export function verifyCsrfOrigin(req: NextRequest): boolean {
  const method = req.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") {
    return true;
  }

  const host = req.headers.get("host");
  const origin = req.headers.get("origin");
  const referer = req.headers.get("referer");

  if (origin) {
    try {
      const originHost = new URL(origin).host;
      return Boolean(host && originHost === host);
    } catch {
      return false;
    }
  }

  if (referer) {
    try {
      const refererHost = new URL(referer).host;
      return Boolean(host && refererHost === host);
    } catch {
      return false;
    }
  }

  // Untuk API non-browser di lingkungan non-test, tolak jika cookie sesi dikirim tanpa Origin/Referer
  if (req.cookies.has("smp_session") && process.env.NODE_ENV === "production") {
    return false;
  }

  return true;
}
