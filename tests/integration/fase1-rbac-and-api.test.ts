import { describe, expect, it, beforeAll } from "vitest";
import { NextRequest } from "next/server";
import type { Peran } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { signSessionToken, SESSION_COOKIE_NAME } from "@/lib/auth/session";
import { POST as loginPost } from "@/app/api/auth/login/route";
import { GET as usersGet, POST as usersPost } from "@/app/api/admin/users/route";
import { PATCH as userPatch } from "@/app/api/admin/users/[id]/route";
import { GET as siswaGet, POST as siswaPost } from "@/app/api/siswa/route";
import { GET as siswaByIdGet } from "@/app/api/siswa/[id]/route";
import { POST as importSiswaPost } from "@/app/api/siswa/import/route";
import { POST as jadwalPost } from "@/app/api/jadwal/route";

async function makeAuthedRequest(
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
  if (body instanceof FormData) {
    reqBody = body;
  } else if (body !== undefined) {
    headers["content-type"] = "application/json";
    reqBody = JSON.stringify(body);
  }
  return new NextRequest(new URL(url, "http://127.0.0.1:3000"), {
    method,
    headers,
    body: reqBody,
  });
}

describe("Fase 1 - Integrasi API, RBAC, dan Kriteria Penerimaan P0", () => {
  let usersByRole: Record<Peran, { id: string; peran: Peran; nama: string }>;
  let ortuBudi: { id: string; peran: Peran; nama: string };
  let siswaBudiId = "";
  let tahunAktifId = "";
  let kelas7AId = "";
  let mapelMtkId = "";

  beforeAll(async () => {
    const allUsers = await prisma.user.findMany();
    const map = {} as Record<Peran, { id: string; peran: Peran; nama: string }>;
    for (const u of allUsers) {
      if (u.username === "ortu_budi") {
        ortuBudi = { id: u.id, peran: u.peran, nama: u.nama };
      } else if (!map[u.peran]) {
        map[u.peran] = { id: u.id, peran: u.peran, nama: u.nama };
      }
    }
    usersByRole = map;

    const budi = await prisma.siswa.findUniqueOrThrow({ where: { nis: "2026003" } });
    siswaBudiId = budi.id;

    const ta = await prisma.tahunAjaran.findFirstOrThrow({ where: { isAktif: true } });
    tahunAktifId = ta.id;

    const k7a = await prisma.kelas.findFirstOrThrow({ where: { nama: "7A" } });
    kelas7AId = k7a.id;

    const mtk = await prisma.mataPelajaran.findUniqueOrThrow({ where: { kode: "MTK-7" } });
    mapelMtkId = mtk.id;
  });

  it("FR-AUTH-01: login valid berhasil, login gagal ditolak & dibatasi setelah 5x", async () => {
    const validReq = new NextRequest("http://127.0.0.1:3000/api/auth/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ username: "tu_umum", password: "Password123!" }),
    });
    const validRes = await loginPost(validReq);
    expect(validRes.status).toBe(200);
    const validJson = await validRes.json();
    expect(validJson.redirectTo).toBe("/tu-umum");

    const testUser = `ratelimit_${Date.now()}`;
    for (let i = 0; i < 4; i++) {
      const r = await loginPost(
        new NextRequest("http://127.0.0.1:3000/api/auth/login", {
          method: "POST",
          headers: { "content-type": "application/json", "x-forwarded-for": "10.0.0.99" },
          body: JSON.stringify({ username: testUser, password: "wrong" }),
        })
      );
      expect(r.status).toBe(401);
    }

    const lockedRes = await loginPost(
      new NextRequest("http://127.0.0.1:3000/api/auth/login", {
        method: "POST",
        headers: { "content-type": "application/json", "x-forwarded-for": "10.0.0.99" },
        body: JSON.stringify({ username: testUser, password: "wrong" }),
      })
    );
    expect(lockedRes.status).toBe(429);

    await prisma.loginAttempt.deleteMany({
      where: { identifier: `${testUser}::10.0.0.99` },
    });
  });

  it("FR-AUTH-02: seluruh peran selain TU_UMUM ditolak (403) pada endpoint admin/master TU", async () => {
    const nonAdminRoles: Peran[] = [
      "TU_KEUANGAN",
      "GURU_KELAS",
      "GURU_BIDANG",
      "TIM_KEAGAMAAN",
      "ORANG_TUA",
    ];

    for (const role of nonAdminRoles) {
      const actor = usersByRole[role];
      const rUsers = await usersGet(
        await makeAuthedRequest("http://127.0.0.1:3000/api/admin/users", "GET", actor)
      );
      expect(rUsers.status).toBe(403);

      const rCreateSiswa = await siswaPost(
        await makeAuthedRequest("http://127.0.0.1:3000/api/siswa", "POST", actor, {
          nis: "999",
          nisn: "999",
          nama: "Uji",
          jenisKelamin: "L",
          tempatLahir: "Bandung",
          tanggalLahir: "2013-01-01",
          alamat: "Alamat",
          namaAyah: "Ayah",
          namaIbu: "Ibu",
        })
      );
      expect(rCreateSiswa.status).toBe(403);
    }
  });

  it("FR-AUTH-03: Orang Tua hanya melihat anak yang terhubung dan ditolak (403) mengakses siswa lain", async () => {
    const ortuAhmad = usersByRole.ORANG_TUA;
    const listRes = await siswaGet(
      await makeAuthedRequest("http://127.0.0.1:3000/api/siswa", "GET", ortuAhmad)
    );
    expect(listRes.status).toBe(200);
    const listJson = await listRes.json();
    const nisList = listJson.data.map((s: { nis: string }) => s.nis);
    expect(nisList).toContain("2026001");
    expect(nisList).not.toContain("2026003");

    const forbiddenRes = await siswaByIdGet(
      await makeAuthedRequest(`http://127.0.0.1:3000/api/siswa/${siswaBudiId}`, "GET", ortuAhmad),
      { params: Promise.resolve({ id: siswaBudiId }) }
    );
    expect(forbiddenRes.status).toBe(403);

    const allowedRes = await siswaByIdGet(
      await makeAuthedRequest(`http://127.0.0.1:3000/api/siswa/${siswaBudiId}`, "GET", ortuBudi),
      { params: Promise.resolve({ id: siswaBudiId }) }
    );
    expect(allowedRes.status).toBe(200);
  });

  it("FR-AUTH-04: akun nonaktif ditolak login", async () => {
    const uname = `nonaktif_${Date.now()}`;
    const createRes = await usersPost(
      await makeAuthedRequest("http://127.0.0.1:3000/api/admin/users", "POST", usersByRole.TU_UMUM, {
        username: uname,
        nama: "Akun Nonaktif Uji",
        peran: "GURU_BIDANG",
        password: "Password123!",
      })
    );
    expect(createRes.status).toBe(201);
    const created = (await createRes.json()).data;

    const patchRes = await userPatch(
      await makeAuthedRequest(
        `http://127.0.0.1:3000/api/admin/users/${created.id}`,
        "PATCH",
        usersByRole.TU_UMUM,
        { statusAktif: false }
      ),
      { params: Promise.resolve({ id: created.id }) }
    );
    expect(patchRes.status).toBe(200);

    const loginRes = await loginPost(
      new NextRequest("http://127.0.0.1:3000/api/auth/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ username: uname, password: "Password123!" }),
      })
    );
    expect(loginRes.status).toBe(403);

    await prisma.user.delete({ where: { id: created.id } });
  });

  it("FR-TU-01 & FR-TU-02: menolak duplikat NIS/NISN dan menolak jadwal bentrok", async () => {
    const dupSiswa = await siswaPost(
      await makeAuthedRequest("http://127.0.0.1:3000/api/siswa", "POST", usersByRole.TU_UMUM, {
        nis: "2026001",
        nisn: "9999999991",
        nama: "Duplikat NIS",
        jenisKelamin: "L",
        tempatLahir: "Bandung",
        tanggalLahir: "2013-01-01",
        alamat: "Jl. Test",
        namaAyah: "Ayah",
        namaIbu: "Ibu",
      })
    );
    expect(dupSiswa.status).toBe(409);

    const bentrokJadwal = await jadwalPost(
      await makeAuthedRequest("http://127.0.0.1:3000/api/jadwal", "POST", usersByRole.TU_UMUM, {
        mapelId: mapelMtkId,
        kelasId: kelas7AId,
        tahunAjaranId: tahunAktifId,
        guruId: usersByRole.GURU_BIDANG.id,
        hari: "SENIN",
        jamMulai: "08:00",
        jamSelesai: "09:15",
      })
    );
    expect(bentrokJadwal.status).toBe(409);
  });

  it("FR-TU-05: impor CSV siswa menyimpan baris valid dan melaporkan baris gagal", async () => {
    const uniq = Date.now().toString().slice(-6);
    const csvContent = [
      "nis,nisn,nama,jenis_kelamin,tempat_lahir,tanggal_lahir,alamat,nama_ayah,nama_ibu,kelas",
      `IMP${uniq}1,0098${uniq}1,Salman Al-Farisi,L,Bandung,2013-03-10,Jl. Damai 1,Farisi,Aminah,7A`,
      `2026001,0098${uniq}2,Baris Duplikat NIS,L,Bandung,2013-03-10,Jl. Damai 2,Ayah,Ibu,7A`,
      `IMP${uniq}3,0098${uniq}3,,P,Bandung,2013-03-10,Jl. Damai 3,Ayah,Ibu,7A`,
    ].join("\n");

    const file = new File([csvContent], "siswa-uji.csv", { type: "text/csv" });
    const formData = new FormData();
    formData.append("file", file);

    const res = await importSiswaPost(
      await makeAuthedRequest(
        "http://127.0.0.1:3000/api/siswa/import",
        "POST",
        usersByRole.TU_UMUM,
        formData
      )
    );
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.berhasilCount).toBe(1);
    expect(json.gagalCount).toBe(2);
    expect(json.barisGagal).toHaveLength(2);

    await prisma.siswa.deleteMany({ where: { nis: `IMP${uniq}1` } });
  });
});
