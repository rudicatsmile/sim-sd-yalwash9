import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { loginSchema } from "@/lib/validators/fase1";
import { verifyPassword } from "@/lib/auth/password";
import {
  buildLoginIdentifier,
  checkLoginRateLimit,
  clearLoginAttempts,
  recordFailedLoginAttempt,
} from "@/lib/auth/rate-limit";
import { getSessionCookieOptions, isRequestHttps, signSessionToken } from "@/lib/auth/session";
import { ROLE_HOME_PATH } from "@/lib/rbac/guard";
import { verifyCsrfOrigin } from "@/lib/auth/csrf";
import { getPublicSystemConfig } from "@/lib/config/system-config";

function getClientIp(req: NextRequest): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return req.headers.get("x-real-ip") ?? "local";
}

export async function POST(req: NextRequest) {
  if (!verifyCsrfOrigin(req)) {
    return NextResponse.json(
      { error: "Permintaan ditolak oleh proteksi CSRF." },
      { status: 403 }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Input tidak valid." },
      { status: 400 }
    );
  }

  const { username, password } = parsed.data;
  const identifier = buildLoginIdentifier(username, getClientIp(req));

  const rateCheck = await checkLoginRateLimit(identifier);
  if (!rateCheck.allowed) {
    const menit = Math.ceil((rateCheck.retryAfterSeconds ?? 60) / 60);
    return NextResponse.json(
      {
        error: `Terlalu banyak percobaan login gagal. Coba lagi dalam ${menit} menit.`,
      },
      { status: 429 }
    );
  }

  const user = await prisma.user.findUnique({
    where: { username },
  });

  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    const attemptResult = await recordFailedLoginAttempt(identifier);
    if (attemptResult.locked) {
      return NextResponse.json(
        {
          error:
            "Terlalu banyak percobaan login gagal. Akun sementara dibatasi selama 15 menit.",
        },
        { status: 429 }
      );
    }
    return NextResponse.json(
      {
        error: `Username atau kata sandi salah. Sisa percobaan: ${attemptResult.remainingAttempts}.`,
      },
      { status: 401 }
    );
  }

  if (!user.statusAktif) {
    return NextResponse.json(
      { error: "Akun Anda berstatus nonaktif. Hubungi TU Umum." },
      { status: 403 }
    );
  }

  await clearLoginAttempts(identifier);

  const sysConfig = await getPublicSystemConfig();
  if (sysConfig.maintenanceMode && user.peran !== "SUPER_ADMIN") {
    return NextResponse.json(
      { error: `Mode Pemeliharaan Aktif: ${sysConfig.maintenanceMessage}` },
      { status: 503 }
    );
  }

  const token = await signSessionToken({
    userId: user.id,
    peran: user.peran,
    nama: user.nama,
  });

  const res = NextResponse.json({
    user: {
      id: user.id,
      username: user.username,
      nama: user.nama,
      peran: user.peran,
    },
    redirectTo: ROLE_HOME_PATH[user.peran],
  });

  const cookieOpts = getSessionCookieOptions(isRequestHttps(req));
  res.cookies.set(cookieOpts.name, token, cookieOpts);
  return res;
}
