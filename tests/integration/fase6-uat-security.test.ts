import { describe, expect, it, beforeAll } from "vitest";
import { NextRequest } from "next/server";
import type { Peran } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { SESSION_COOKIE_NAME, signSessionToken } from "@/lib/auth/session";
import { GET as healthGet } from "@/app/api/health/route";
import { GET as usersGet } from "@/app/api/admin/users/route";
import { GET as pembayaranGet } from "@/app/api/pembayaran/route";
import { POST as absensiPost } from "@/app/api/absensi/route";
import { POST as formatifPost } from "@/app/api/nilai/formatif/route";
import { POST as setoranPost } from "@/app/api/keagamaan/saliha/setoran/route";
import { GET as ortuDashGet } from "@/app/api/orang-tua/dashboard/route";
import { GET as notifikasiGet } from "@/app/api/notifikasi/route";

async function authedReq(
  url: string,
  method: string,
  user: { id: string; peran: Peran; nama: string },
  body?: unknown
) {
  const token = await signSessionToken({
    userId: user.id,
    peran: user.peran,
    nama: user.nama,
  });
  return new NextRequest(new URL(url, "http://localhost:3000"), {
    method,
    headers: {
      cookie: `${SESSION_COOKIE_NAME}=${token}`,
      ...(body !== undefined ? { "content-type": "application/json" } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
}

describe("Fase 6 - Stabilisasi, Audit Keamanan, Matriks RBAC & Kesehatan Sistem", () => {
  let users: Record<Peran, { id: string; peran: Peran; nama: string }>;

  beforeAll(async () => {
    const allUsers = await prisma.user.findMany();
    const map = {} as Record<Peran, { id: string; peran: Peran; nama: string }>;
    for (const u of allUsers) {
      if (!map[u.peran]) map[u.peran] = { id: u.id, peran: u.peran, nama: u.nama };
    }
    users = map;
  });

  it("Health check database terhubung", async () => {
    const res = await healthGet();
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.status).toBe("ok");
  });

  it("Keamanan: /api/admin/users tidak pernah membocorkan passwordHash", async () => {
    const res = await usersGet(
      await authedReq("http://localhost:3000/api/admin/users", "GET", users.TU_UMUM)
    );
    expect(res.status).toBe(200);
    const json = await res.json();
    for (const u of json.data) {
      expect("passwordHash" in u).toBe(false);
    }
  });

  it("Matriks Hak Akses RBAC: permintaan tanpa sesi ditolak 401 dan akses lintas peran ditolak 403", async () => {
    const anonRes = await usersGet(new NextRequest("http://localhost:3000/api/admin/users"));
    expect(anonRes.status).toBe(401);

    // TU_KEUANGAN tidak boleh mengakses absensi, penilaian, keagamaan, atau dashboard ortu
    expect(
      (
        await absensiPost(
          await authedReq("http://localhost:3000/api/absensi", "POST", users.TU_KEUANGAN, {})
        )
      ).status
    ).toBe(403);
    expect(
      (
        await formatifPost(
          await authedReq("http://localhost:3000/api/nilai/formatif", "POST", users.TU_KEUANGAN, {})
        )
      ).status
    ).toBe(403);
    expect(
      (
        await setoranPost(
          await authedReq(
            "http://localhost:3000/api/keagamaan/saliha/setoran",
            "POST",
            users.TU_KEUANGAN,
            {}
          )
        )
      ).status
    ).toBe(403);
    expect(
      (
        await ortuDashGet(
          await authedReq("http://localhost:3000/api/orang-tua/dashboard", "GET", users.TU_KEUANGAN)
        )
      ).status
    ).toBe(403);

    // ORANG_TUA ditolak di semua endpoint staf
    expect(
      (
        await pembayaranGet(
          await authedReq("http://localhost:3000/api/pembayaran", "GET", users.ORANG_TUA)
        )
      ).status
    ).toBe(403);
    expect(
      (
        await notifikasiGet(
          await authedReq("http://localhost:3000/api/notifikasi", "GET", users.ORANG_TUA)
        )
      ).status
    ).toBe(403);
  });
});
