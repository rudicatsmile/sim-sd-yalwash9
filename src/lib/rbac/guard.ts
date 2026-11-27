import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { NextResponse, type NextRequest } from "next/server";
import type { Peran, User } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/auth/session";
import { verifyCsrfOrigin } from "@/lib/auth/csrf";
import { getPublicSystemConfig } from "@/lib/config/system-config";

export const ROLE_HOME_PATH: Record<Peran, string> = {
  SUPER_ADMIN: "/super-admin",
  TU_UMUM: "/tu-umum",
  TU_KEUANGAN: "/tu-keuangan",
  GURU_KELAS: "/guru-kelas",
  GURU_BIDANG: "/guru-bidang",
  TIM_KEAGAMAAN: "/keagamaan",
  ORANG_TUA: "/orang-tua",
};

export const ROLE_LABEL: Record<Peran, string> = {
  SUPER_ADMIN: "Super Admin",
  TU_UMUM: "TU Umum",
  TU_KEUANGAN: "TU Keuangan",
  GURU_KELAS: "Guru Kelas",
  GURU_BIDANG: "Guru Bidang",
  TIM_KEAGAMAAN: "Tim Keagamaan",
  ORANG_TUA: "Orang Tua / Wali",
};

export type AuthUser = Pick<
  User,
  "id" | "username" | "nama" | "kontak" | "peran" | "statusAktif" | "waConsent"
>;

export async function getSessionUserFromCookies(): Promise<AuthUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  const payload = await verifySessionToken(token);
  if (!payload) {
    console.warn("[AUTH] Cookie smp_session ada tetapi payload tidak valid atau kedaluwarsa.");
    return null;
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: {
        id: true,
        username: true,
        nama: true,
        kontak: true,
        peran: true,
        statusAktif: true,
        waConsent: true,
      },
    });

    if (!user || !user.statusAktif) return null;
    return user;
  } catch (error) {
    console.error("[AUTH] Gagal memverifikasi user sesi di database:", error);
    return null;
  }
}

export async function requirePageRole(allowedRoles?: Peran[]): Promise<AuthUser> {
  const user = await getSessionUserFromCookies();
  if (!user) {
    const cookieStore = await cookies();
    const hadSessionCookie = cookieStore.has(SESSION_COOKIE_NAME);
    redirect(hadSessionCookie ? "/login?next=session_expired" : "/login");
  }
  const sysConfig = await getPublicSystemConfig();
  if (sysConfig.maintenanceMode && user.peran !== "SUPER_ADMIN") {
    redirect("/maintenance");
  }
  if (allowedRoles && !allowedRoles.includes(user.peran)) {
    redirect(ROLE_HOME_PATH[user.peran]);
  }
  return user;
}

export async function requireApiAuth(
  req: NextRequest,
  allowedRoles?: Peran[]
): Promise<{ user: AuthUser } | { error: NextResponse }> {
  if (!verifyCsrfOrigin(req)) {
    return {
      error: NextResponse.json(
        { error: "Permintaan ditolak oleh proteksi CSRF." },
        { status: 403 }
      ),
    };
  }

  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const payload = await verifySessionToken(token);
  if (!payload) {
    return {
      error: NextResponse.json(
        { error: "Sesi tidak valid atau telah berakhir. Silakan login kembali." },
        { status: 401 }
      ),
    };
  }

  const user = await prisma.user.findUnique({
    where: { id: payload.userId },
    select: {
      id: true,
      username: true,
      nama: true,
      kontak: true,
      peran: true,
      statusAktif: true,
      waConsent: true,
    },
  });

  if (!user || !user.statusAktif) {
    return {
      error: NextResponse.json(
        { error: "Akun tidak aktif atau tidak ditemukan." },
        { status: 401 }
      ),
    };
  }

  if (allowedRoles && !allowedRoles.includes(user.peran)) {
    return {
      error: NextResponse.json(
        { error: "Anda tidak memiliki hak akses untuk modul ini." },
        { status: 403 }
      ),
    };
  }

  if (user.peran !== "SUPER_ADMIN" && !req.nextUrl.pathname.startsWith("/api/auth/")) {
    const sysConfig = await getPublicSystemConfig();
    if (sysConfig.maintenanceMode) {
      return {
        error: NextResponse.json(
          { error: sysConfig.maintenanceMessage },
          { status: 503 }
        ),
      };
    }
  }

  return { user };
}

export async function checkParentStudentRelation(
  userId: string,
  siswaId: string
): Promise<boolean> {
  const rel = await prisma.relasiWaliSiswa.findUnique({
    where: { userId_siswaId: { userId, siswaId } },
    select: { id: true },
  });
  return Boolean(rel);
}
