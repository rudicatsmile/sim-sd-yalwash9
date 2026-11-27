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

  const hostHeader =
    req.headers.get("x-forwarded-host") ||
    req.headers.get("x-original-host") ||
    req.headers.get("host") ||
    "";
  const expectedHost = hostHeader.split(":")[0].trim().toLowerCase();

  const origin = req.headers.get("origin");
  const referer = req.headers.get("referer");

  if (origin) {
    try {
      const originHost = new URL(origin).hostname.toLowerCase();
      if (expectedHost && originHost === expectedHost) return true;
      if (originHost === "portal-sd.yalwash9.org") return true;
      if (originHost === "localhost" || originHost === "127.0.0.1") return true;
      return false;
    } catch {
      return false;
    }
  }

  if (referer) {
    try {
      const refererHost = new URL(referer).hostname.toLowerCase();
      if (expectedHost && refererHost === expectedHost) return true;
      if (refererHost === "portal-sd.yalwash9.org") return true;
      if (refererHost === "localhost" || refererHost === "127.0.0.1") return true;
      return false;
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
