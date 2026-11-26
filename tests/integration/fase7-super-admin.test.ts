import { describe, expect, it, beforeAll, afterAll } from "vitest";
import { NextRequest } from "next/server";
import type { Peran } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { SESSION_COOKIE_NAME, signSessionToken } from "@/lib/auth/session";
import { POST as loginPost } from "@/app/api/auth/login/route";
import { GET as auditLogGet } from "@/app/api/admin/audit-log/route";
import { GET as usersGet, POST as usersPost } from "@/app/api/admin/users/route";
import { PATCH as userPatch } from "@/app/api/admin/users/[id]/route";
import { POST as userResetPwPost } from "@/app/api/admin/users/[id]/reset-password/route";
import { GET as siswaGet, POST as siswaPost } from "@/app/api/siswa/route";
import { GET as mapelGet } from "@/app/api/mapel/route";
import { GET as jadwalGet } from "@/app/api/jadwal/route";
import { GET as tabunganGet, POST as tabunganPost } from "@/app/api/tabungan/route";
import { GET as pembayaranGet, POST as pembayaranPost } from "@/app/api/pembayaran/route";
import { GET as absensiGet, POST as absensiPost } from "@/app/api/absensi/route";
import { GET as tugasGet, POST as tugasPost } from "@/app/api/tugas/route";
import { GET as jurnalGet } from "@/app/api/jurnal/route";
import { POST as formatifPost } from "@/app/api/nilai/formatif/route";
import { GET as rekapGet } from "@/app/api/nilai/rekap/route";
import {
  GET as salihaSetoranGet,
  POST as salihaSetoranPost,
} from "@/app/api/keagamaan/saliha/setoran/route";
import { GET as ortuAnakGet } from "@/app/api/orang-tua/anak/route";
import { GET as ortuDashGet } from "@/app/api/orang-tua/dashboard/route";
import { GET as notifikasiGet } from "@/app/api/notifikasi/route";
import { GET as bobotGet } from "@/app/api/konfigurasi/bobot-nilai/route";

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
  const headers: Record<string, string> = {
    cookie: `${SESSION_COOKIE_NAME}=${token}`,
  };
  let reqBody: BodyInit | undefined;
  if (body !== undefined) {
    headers["content-type"] = "application/json";
    reqBody = JSON.stringify(body);
  }
  return new NextRequest(new URL(url, "http://127.0.0.1:3000"), {
    method,
    headers,
    body: reqBody,
  });
}

describe("Fase 7 - Role Super Admin (FR-AUTH-04 & FR-AUTH-05)", () => {
  let usersByRole: Record<Peran, { id: string; peran: Peran; nama: string }>;
  let superAdmin: { id: string; peran: Peran; nama: string };
  let tuUmum: { id: string; peran: Peran; nama: string };
  let ortuAhmad: { id: string; peran: Peran; nama: string };
  let kelas7AId = "";
  let mapelMtkId = "";
  let ahmadId = "";
  const createdTestUserIds: string[] = [];

  beforeAll(async () => {
    const allUsers = await prisma.user.findMany();
    const map = {} as Record<Peran, { id: string; peran: Peran; nama: string }>;
    for (const u of allUsers) {
      if (!map[u.peran]) {
        map[u.peran] = { id: u.id, peran: u.peran, nama: u.nama };
      }
      if (u.username === "super_admin") {
        superAdmin = { id: u.id, peran: u.peran, nama: u.nama };
      } else if (u.username === "tu_umum") {
        tuUmum = { id: u.id, peran: u.peran, nama: u.nama };
      } else if (u.username === "ortu_ahmad") {
        ortuAhmad = { id: u.id, peran: u.peran, nama: u.nama };
      }
    }
    usersByRole = map;

    const k7a = await prisma.kelas.findFirstOrThrow({ where: { nama: "7A" } });
    kelas7AId = k7a.id;

    const mtk = await prisma.mataPelajaran.findUniqueOrThrow({ where: { kode: "MTK-7" } });
    mapelMtkId = mtk.id;

    const ahmad = await prisma.siswa.findUniqueOrThrow({ where: { nis: "2026001" } });
    ahmadId = ahmad.id;
  });

  afterAll(async () => {
    if (createdTestUserIds.length > 0) {
      await prisma.auditLog.deleteMany({
        where: { entitas: "User", entitasId: { in: createdTestUserIds } },
      });
      await prisma.user.deleteMany({
        where: { id: { in: createdTestUserIds } },
      });
    }
  });

  it("FR-AUTH-01 & FR-AUTH-05: login super_admin mengarah ke /super-admin", async () => {
    const req = new NextRequest("http://127.0.0.1:3000/api/auth/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ username: "super_admin", password: "Password123!" }),
    });
    const res = await loginPost(req);
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.user.peran).toBe("SUPER_ADMIN");
    expect(json.redirectTo).toBe("/super-admin");
  });

  it("FR-AUTH-05: hanya SUPER_ADMIN yang dapat membaca /api/admin/audit-log", async () => {
    const okRes = await auditLogGet(
      await authedReq("http://127.0.0.1:3000/api/admin/audit-log?limit=10", "GET", superAdmin)
    );
    expect(okRes.status).toBe(200);
    const okJson = await okRes.json();
    expect(Array.isArray(okJson.data)).toBe(true);

    const nonSuperRoles: Peran[] = [
      "TU_UMUM",
      "TU_KEUANGAN",
      "GURU_KELAS",
      "GURU_BIDANG",
      "TIM_KEAGAMAAN",
      "ORANG_TUA",
    ];
    for (const role of nonSuperRoles) {
      const denied = await auditLogGet(
        await authedReq("http://127.0.0.1:3000/api/admin/audit-log", "GET", usersByRole[role])
      );
      expect(denied.status).toBe(403);
    }
  });

  it("FR-AUTH-04 & FR-AUTH-05: anti-eskalasi hak akses TU Umum terhadap akun SUPER_ADMIN", async () => {
    // TU Umum mencoba membuat akun SUPER_ADMIN -> 403
    const createDenied = await usersPost(
      await authedReq("http://127.0.0.1:3000/api/admin/users", "POST", tuUmum, {
        username: "hack_sa",
        nama: "Hack SA",
        password: "Password123!",
        peran: "SUPER_ADMIN",
      })
    );
    expect(createDenied.status).toBe(403);

    // TU Umum mencoba menonaktifkan akun SUPER_ADMIN -> 403
    const patchDenied = await userPatch(
      await authedReq(`http://127.0.0.1:3000/api/admin/users/${superAdmin.id}`, "PATCH", tuUmum, {
        statusAktif: false,
      }),
      { params: Promise.resolve({ id: superAdmin.id }) }
    );
    expect(patchDenied.status).toBe(403);

    // TU Umum mencoba mempromosikan akun biasa ke SUPER_ADMIN -> 403
    const promoteDenied = await userPatch(
      await authedReq(`http://127.0.0.1:3000/api/admin/users/${ortuAhmad.id}`, "PATCH", tuUmum, {
        peran: "SUPER_ADMIN",
      }),
      { params: Promise.resolve({ id: ortuAhmad.id }) }
    );
    expect(promoteDenied.status).toBe(403);

    // TU Umum mencoba reset kata sandi akun SUPER_ADMIN -> 403
    const resetDenied = await userResetPwPost(
      await authedReq(
        `http://127.0.0.1:3000/api/admin/users/${superAdmin.id}/reset-password`,
        "POST",
        tuUmum,
        { password: "NewPassword123!" }
      ),
      { params: Promise.resolve({ id: superAdmin.id }) }
    );
    expect(resetDenied.status).toBe(403);

    // SUPER_ADMIN dapat membuat, melihat, mengubah, dan mereset akun SUPER_ADMIN baru
    const uniqueUsername = `sa_test_${Date.now()}`;
    const createOk = await usersPost(
      await authedReq("http://127.0.0.1:3000/api/admin/users", "POST", superAdmin, {
        username: uniqueUsername,
        nama: "Super Admin Uji",
        password: "Password123!",
        peran: "SUPER_ADMIN",
      })
    );
    expect(createOk.status).toBe(201);
    const createdJson = await createOk.json();
    const newSaId = createdJson.data.id as string;
    createdTestUserIds.push(newSaId);

    const listOk = await usersGet(
      await authedReq("http://127.0.0.1:3000/api/admin/users", "GET", superAdmin)
    );
    expect(listOk.status).toBe(200);

    const resetOk = await userResetPwPost(
      await authedReq(
        `http://127.0.0.1:3000/api/admin/users/${newSaId}/reset-password`,
        "POST",
        superAdmin,
        { password: "Password123!" }
      ),
      { params: Promise.resolve({ id: newSaId }) }
    );
    expect(resetOk.status).toBe(200);
  });

  it("FR-AUTH-02 & FR-AUTH-05: SUPER_ADMIN dapat membaca seluruh modul & melihat semua anak di tampilan Ortu", async () => {
    const endpoints: Array<() => Promise<Response>> = [
      async () => siswaGet(await authedReq("http://127.0.0.1:3000/api/siswa", "GET", superAdmin)),
      async () => mapelGet(await authedReq("http://127.0.0.1:3000/api/mapel", "GET", superAdmin)),
      async () => jadwalGet(await authedReq("http://127.0.0.1:3000/api/jadwal", "GET", superAdmin)),
      async () => tabunganGet(await authedReq("http://127.0.0.1:3000/api/tabungan", "GET", superAdmin)),
      async () => pembayaranGet(await authedReq("http://127.0.0.1:3000/api/pembayaran", "GET", superAdmin)),
      async () =>
        absensiGet(
          await authedReq(`http://127.0.0.1:3000/api/absensi?kelasId=${kelas7AId}`, "GET", superAdmin)
        ),
      async () => tugasGet(await authedReq("http://127.0.0.1:3000/api/tugas", "GET", superAdmin)),
      async () => jurnalGet(await authedReq("http://127.0.0.1:3000/api/jurnal", "GET", superAdmin)),
      async () =>
        rekapGet(
          await authedReq(
            `http://127.0.0.1:3000/api/nilai/rekap?kelasId=${kelas7AId}&mapelId=${mapelMtkId}`,
            "GET",
            superAdmin
          )
        ),
      async () =>
        salihaSetoranGet(
          await authedReq("http://127.0.0.1:3000/api/keagamaan/saliha/setoran", "GET", superAdmin)
        ),
      async () => ortuAnakGet(await authedReq("http://127.0.0.1:3000/api/orang-tua/anak", "GET", superAdmin)),
      async () =>
        ortuDashGet(
          await authedReq(
            `http://127.0.0.1:3000/api/orang-tua/dashboard?siswaId=${ahmadId}`,
            "GET",
            superAdmin
          )
        ),
      async () => notifikasiGet(await authedReq("http://127.0.0.1:3000/api/notifikasi", "GET", superAdmin)),
      async () =>
        bobotGet(await authedReq("http://127.0.0.1:3000/api/konfigurasi/bobot-nilai", "GET", superAdmin)),
    ];

    for (const callEndpoint of endpoints) {
      const res = await callEndpoint();
      expect(res.status).toBe(200);
    }
  });

  it("FR-AUTH-02 & FR-AUTH-05: SUPER_ADMIN tetap ditolak (403) saat mencoba mutasi operasional", async () => {
    const deniedCalls: Array<() => Promise<Response>> = [
      async () =>
        siswaPost(
          await authedReq("http://127.0.0.1:3000/api/siswa", "POST", superAdmin, {
            nis: "999999",
            nisn: "9999999999",
            nama: "Test SA",
          })
        ),
      async () =>
        absensiPost(
          await authedReq("http://127.0.0.1:3000/api/absensi", "POST", superAdmin, {
            kelasId: kelas7AId,
            tanggal: "2026-10-01",
            entries: [],
          })
        ),
      async () =>
        tabunganPost(
          await authedReq("http://127.0.0.1:3000/api/tabungan", "POST", superAdmin, {
            siswaId: ahmadId,
            tanggal: "2026-10-01",
            nominal: 10000,
          })
        ),
      async () =>
        pembayaranPost(
          await authedReq("http://127.0.0.1:3000/api/pembayaran", "POST", superAdmin, {
            siswaId: ahmadId,
            jenis: "SPP",
            periodeBulan: "2026-10",
            nominal: 100000,
            nominalTerbayar: 100000,
          })
        ),
      async () =>
        tugasPost(
          await authedReq("http://127.0.0.1:3000/api/tugas", "POST", superAdmin, {
            judul: "Tidak Boleh",
          })
        ),
      async () =>
        formatifPost(
          await authedReq("http://127.0.0.1:3000/api/nilai/formatif", "POST", superAdmin, {
            kelasId: kelas7AId,
            mapelId: mapelMtkId,
            tanggal: "2026-10-01",
            bab: "Bab 1",
            subbab: "1.1",
            entries: [],
          })
        ),
      async () =>
        salihaSetoranPost(
          await authedReq("http://127.0.0.1:3000/api/keagamaan/saliha/setoran", "POST", superAdmin, {
            siswaId: ahmadId,
            tanggal: "2026-10-01",
          })
        ),
    ];

    for (const callMutation of deniedCalls) {
      const res = await callMutation();
      expect(res.status).toBe(403);
    }
  });
});
