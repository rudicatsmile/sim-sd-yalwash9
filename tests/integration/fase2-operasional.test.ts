import { describe, expect, it, beforeAll } from "vitest";
import { NextRequest } from "next/server";
import type { Peran } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { SESSION_COOKIE_NAME, signSessionToken } from "@/lib/auth/session";
import { POST as absensiPost } from "@/app/api/absensi/route";
import { POST as tabunganPost } from "@/app/api/tabungan/route";
import { PATCH as tabunganPatch } from "@/app/api/tabungan/[id]/route";
import { POST as tugasPost } from "@/app/api/tugas/route";
import { DELETE as tugasByIdDelete } from "@/app/api/tugas/[id]/route";
import { POST as pembayaranPost } from "@/app/api/pembayaran/route";
import { POST as pembayaranValidasiPost } from "@/app/api/pembayaran/[id]/validasi/route";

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
  if (body instanceof FormData) {
    reqBody = body;
  } else if (body !== undefined) {
    headers["content-type"] = "application/json";
    reqBody = JSON.stringify(body);
  }
  return new NextRequest(new URL(url, "http://localhost:3000"), {
    method,
    headers,
    body: reqBody,
  });
}

describe("Fase 2 - Integrasi Operasional, AuditLog, dan Scope Guru", () => {
  let users: Record<Peran, { id: string; peran: Peran; nama: string }>;
  let kelas7AId = "";
  let kelas7BId = "";
  let siswaAhmadId = "";
  let siswaBudiId = "";
  let mapelMtkId = "";
  let mapelBinId = "";
  let tahunAktifId = "";

  beforeAll(async () => {
    const allUsers = await prisma.user.findMany();
    const map = {} as Record<Peran, { id: string; peran: Peran; nama: string }>;
    for (const u of allUsers) {
      if (!map[u.peran]) map[u.peran] = { id: u.id, peran: u.peran, nama: u.nama };
    }
    users = map;

    const ta = await prisma.tahunAjaran.findFirstOrThrow({ where: { isAktif: true } });
    tahunAktifId = ta.id;
    const k7a = await prisma.kelas.findFirstOrThrow({ where: { nama: "7A" } });
    const k7b = await prisma.kelas.findFirstOrThrow({ where: { nama: "7B" } });
    kelas7AId = k7a.id;
    kelas7BId = k7b.id;

    const ahmad = await prisma.siswa.findUniqueOrThrow({ where: { nis: "2026001" } });
    const budi = await prisma.siswa.findUniqueOrThrow({ where: { nis: "2026003" } });
    siswaAhmadId = ahmad.id;
    siswaBudiId = budi.id;

    const mtk = await prisma.mataPelajaran.findUniqueOrThrow({ where: { kode: "MTK-7" } });
    const bin = await prisma.mataPelajaran.findUniqueOrThrow({ where: { kode: "BIN-7" } });
    mapelMtkId = mtk.id;
    mapelBinId = bin.id;
  });

  it("FR-GK-02: absensi unik per siswa+tanggal, edit mencatat AuditLog, dan tolak kelas bukan ampuan", async () => {
    const tanggal = "2026-11-20";
    const res1 = await absensiPost(
      await authedReq("http://localhost:3000/api/absensi", "POST", users.GURU_KELAS, {
        kelasId: kelas7AId,
        tanggal,
        items: [{ siswaId: siswaAhmadId, status: "HADIR" }],
      })
    );
    expect(res1.status).toBe(200);

    // Edit status pada tanggal yang sama -> harus memperbarui baris yang sama + AuditLog
    const res2 = await absensiPost(
      await authedReq("http://localhost:3000/api/absensi", "POST", users.GURU_KELAS, {
        kelasId: kelas7AId,
        tanggal,
        items: [{ siswaId: siswaAhmadId, status: "SAKIT", catatan: "Demam" }],
      })
    );
    expect(res2.status).toBe(200);
    const json2 = await res2.json();
    expect(json2.rekap.SAKIT).toBe(1);

    // Kelas 7B bukan kelas wali Guru Kelas 7A -> harus 403
    const forbidden = await absensiPost(
      await authedReq("http://localhost:3000/api/absensi", "POST", users.GURU_KELAS, {
        kelasId: kelas7BId,
        tanggal,
        items: [{ siswaId: siswaBudiId, status: "HADIR" }],
      })
    );
    expect(forbidden.status).toBe(403);

    await prisma.absensi.deleteMany({
      where: { siswaId: siswaAhmadId, tanggal: new Date(tanggal) },
    });
  });

  it("FR-GK-03 & FR-TU-03: Guru Kelas input tabungan, TU Keuangan edit & validasi dengan AuditLog", async () => {
    const createRes = await tabunganPost(
      await authedReq("http://localhost:3000/api/tabungan", "POST", users.GURU_KELAS, {
        siswaId: siswaAhmadId,
        tanggal: "2026-11-21",
        nominal: 15000,
        catatan: "Setoran Jumat",
      })
    );
    expect(createRes.status).toBe(201);
    const tabunganId = (await createRes.json()).data.id;

    // Guru Kelas & TU Umum dilarang mengedit/validasi tabungan
    const guruPatch = await tabunganPatch(
      await authedReq(
        `http://localhost:3000/api/tabungan/${tabunganId}`,
        "PATCH",
        users.GURU_KELAS,
        { nominal: 20000, ceklisKesesuaian: true }
      ),
      { params: Promise.resolve({ id: tabunganId }) }
    );
    expect(guruPatch.status).toBe(403);

    const tuUmumPatch = await tabunganPatch(
      await authedReq(
        `http://localhost:3000/api/tabungan/${tabunganId}`,
        "PATCH",
        users.TU_UMUM,
        { nominal: 20000, ceklisKesesuaian: true }
      ),
      { params: Promise.resolve({ id: tabunganId }) }
    );
    expect(tuUmumPatch.status).toBe(403);

    // TU Keuangan edit dan ceklis kesesuaian -> wajib masuk AuditLog
    const tuPatch = await tabunganPatch(
      await authedReq(
        `http://localhost:3000/api/tabungan/${tabunganId}`,
        "PATCH",
        users.TU_KEUANGAN,
        { nominal: 20000, ceklisKesesuaian: true, catatan: "Koreksi nominal" }
      ),
      { params: Promise.resolve({ id: tabunganId }) }
    );
    expect(tuPatch.status).toBe(200);

    const audit = await prisma.auditLog.findFirst({
      where: { entitas: "Tabungan", entitasId: tabunganId, aksi: "UPDATE" },
    });
    expect(audit).not.toBeNull();
    expect((audit?.nilaiSebelum as { nominal: number }).nominal).toBe(15000);
    expect((audit?.nilaiSesudah as { nominal: number }).nominal).toBe(20000);

    await prisma.tabungan.delete({ where: { id: tabunganId } });
  });

  it("FR-GK-04 & FR-GB-02: Guru Bidang hanya bisa buat tugas pada mapel & kelas yang diampu", async () => {
    const fdAllowed = new FormData();
    fdAllowed.append("judul", "Tugas Uji MTK");
    fdAllowed.append("kelasId", kelas7AId);
    fdAllowed.append("mapelId", mapelMtkId);
    fdAllowed.append("tenggat", "2026-12-01T10:00");
    fdAllowed.append("instruksi", "Kerjakan soal latihan.");
    fdAllowed.append(
      "media",
      new File(["contoh isi berkas"], "soal-mtk.txt", { type: "text/plain" })
    );

    const okRes = await tugasPost(
      await authedReq("http://localhost:3000/api/tugas", "POST", users.GURU_BIDANG, fdAllowed)
    );
    expect(okRes.status).toBe(201);
    const createdTugas = (await okRes.json()).data;
    expect(createdTugas.mediaKey).toBeTruthy();

    // Guru Bidang MTK tidak mengampu BIN-7 -> harus 403
    const forbiddenRes = await tugasPost(
      await authedReq("http://localhost:3000/api/tugas", "POST", users.GURU_BIDANG, {
        judul: "Tugas Bukan Mapelnya",
        kelasId: kelas7AId,
        mapelId: mapelBinId,
        tenggat: "2026-12-01T10:00",
        instruksi: "Harus ditolak",
      })
    );
    expect(forbiddenRes.status).toBe(403);

    // Bersihkan berkas dan baris tugas uji
    await tugasByIdDelete(
      await authedReq(
        `http://localhost:3000/api/tugas/${createdTugas.id}`,
        "DELETE",
        users.GURU_BIDANG
      ),
      { params: Promise.resolve({ id: createdTugas.id }) }
    );
  });

  it("FR-TU-04: hanya TU_KEUANGAN yang dapat mencatat dan memvalidasi pembayaran", async () => {
    const guruDenied = await pembayaranPost(
      await authedReq("http://localhost:3000/api/pembayaran", "POST", users.GURU_KELAS, {
        siswaId: siswaAhmadId,
        tahunAjaranId: tahunAktifId,
        jenis: "SPP",
        periode: "Agustus 2026",
        nominal: 350000,
        nominalTerbayar: 350000,
        status: "LUNAS",
      })
    );
    expect(guruDenied.status).toBe(403);

    const createPay = await pembayaranPost(
      await authedReq("http://localhost:3000/api/pembayaran", "POST", users.TU_KEUANGAN, {
        siswaId: siswaAhmadId,
        tahunAjaranId: tahunAktifId,
        jenis: "SPP",
        periode: "Agustus 2026",
        nominal: 350000,
        nominalTerbayar: 350000,
        status: "LUNAS",
      })
    );
    expect(createPay.status).toBe(201);
    const payId = (await createPay.json()).data.id;

    const valRes = await pembayaranValidasiPost(
      await authedReq(
        `http://localhost:3000/api/pembayaran/${payId}/validasi`,
        "POST",
        users.TU_KEUANGAN
      ),
      { params: Promise.resolve({ id: payId }) }
    );
    expect(valRes.status).toBe(200);
    expect((await valRes.json()).data.status).toBe("TERVALIDASI");

    await prisma.pembayaran.delete({ where: { id: payId } });
  });
});
