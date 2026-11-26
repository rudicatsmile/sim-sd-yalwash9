import { describe, expect, it, beforeAll } from "vitest";
import { NextRequest } from "next/server";
import type { Peran } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { SESSION_COOKIE_NAME, signSessionToken } from "@/lib/auth/session";
import { POST as setoranPost } from "@/app/api/keagamaan/saliha/setoran/route";
import { POST as ujianSalihaPost } from "@/app/api/keagamaan/saliha/ujian/route";
import { POST as pembelajaranPost } from "@/app/api/keagamaan/takhossus/pembelajaran/route";
import { POST as ujianTakhossusPost } from "@/app/api/keagamaan/takhossus/ujian/route";
import { PUT as kriteriaPut } from "@/app/api/konfigurasi/tahfiz/route";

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
      "content-type": "application/json",
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
}

describe("Fase 4 - Integrasi Keagamaan (Saliha & Takhossus) & RBAC", () => {
  let users: Record<Peran, { id: string; peran: Peran; nama: string }>;
  let siswaFatimahId = "";
  let suratAlFatihahId = "";

  beforeAll(async () => {
    const allUsers = await prisma.user.findMany();
    const map = {} as Record<Peran, { id: string; peran: Peran; nama: string }>;
    for (const u of allUsers) {
      if (!map[u.peran]) map[u.peran] = { id: u.id, peran: u.peran, nama: u.nama };
    }
    users = map;

    const fatimah = await prisma.siswa.findUniqueOrThrow({ where: { nis: "2026002" } });
    siswaFatimahId = fatimah.id;

    const fatihah = await prisma.referensiSurat.findUniqueOrThrow({ where: { nomorSurat: 1 } });
    suratAlFatihahId = fatihah.id;
  });

  it("FR-AUTH-02: peran selain TIM_KEAGAMAAN ditolak (403) pada endpoint keagamaan", async () => {
    for (const role of ["GURU_KELAS", "GURU_BIDANG", "TU_KEUANGAN", "ORANG_TUA"] as Peran[]) {
      const res = await setoranPost(
        await authedReq(
          "http://localhost:3000/api/keagamaan/saliha/setoran",
          "POST",
          users[role],
          {
            siswaId: siswaFatimahId,
            tanggal: "2026-11-26",
            juz: 1,
            suratId: suratAlFatihahId,
            ayatMulai: 1,
            ayatBerhenti: 7,
            musyrifNama: "Ustadz",
          }
        )
      );
      expect(res.status).toBe(403);
    }
  });

  it("FR-KG-02: menolak ayat berhenti melebihi jumlah ayat surat & menyimpan setoran valid", async () => {
    const overAyat = await setoranPost(
      await authedReq(
        "http://localhost:3000/api/keagamaan/saliha/setoran",
        "POST",
        users.TIM_KEAGAMAAN,
        {
          siswaId: siswaFatimahId,
          tanggal: "2026-11-26",
          juz: 1,
          suratId: suratAlFatihahId,
          ayatMulai: 1,
          ayatBerhenti: 10, // Al-Fatihah hanya 7 ayat
          musyrifNama: "Ustadz Farhan",
        }
      )
    );
    expect(overAyat.status).toBe(400);

    const valid = await setoranPost(
      await authedReq(
        "http://localhost:3000/api/keagamaan/saliha/setoran",
        "POST",
        users.TIM_KEAGAMAAN,
        {
          siswaId: siswaFatimahId,
          tanggal: "2026-11-26",
          juz: 1,
          suratId: suratAlFatihahId,
          ayatMulai: 1,
          ayatBerhenti: 7,
          musyrifNama: "Ustadz Farhan",
        }
      )
    );
    expect(valid.status).toBe(201);
    const createdId = (await valid.json()).data.id;
    await prisma.setoranSaliha.delete({ where: { id: createdId } });
  });

  it("FR-KG-03..05: ujian Saliha, pembelajaran Takhossus, ujian Takhossus & kriteria konfigurabel", async () => {
    // Ubah KKM Saliha ke 85 oleh TU Umum (Tim Keagamaan ditolak)
    const deniedCfg = await kriteriaPut(
      await authedReq("http://localhost:3000/api/konfigurasi/tahfiz", "PUT", users.TIM_KEAGAMAAN, {
        program: "SALIHA",
        bobotTajwid: 25,
        bobotTahfiz: 35,
        bobotFashohah: 20,
        bobotKelancaran: 20,
        nilaiMinimumLulus: 85,
      })
    );
    expect(deniedCfg.status).toBe(403);

    const okCfg = await kriteriaPut(
      await authedReq("http://localhost:3000/api/konfigurasi/tahfiz", "PUT", users.TU_UMUM, {
        program: "SALIHA",
        bobotTajwid: 25,
        bobotTahfiz: 35,
        bobotFashohah: 20,
        bobotKelancaran: 20,
        nilaiMinimumLulus: 85,
      })
    );
    expect(okCfg.status).toBe(200);

    const ujianSaliha = await ujianSalihaPost(
      await authedReq(
        "http://localhost:3000/api/keagamaan/saliha/ujian",
        "POST",
        users.TIM_KEAGAMAAN,
        {
          siswaId: siswaFatimahId,
          tanggal: "2026-11-26",
          juz: 30,
          pengujiNama: "Ustadz Farhan",
          tajwid: 80,
          tahfiz: 80,
          fashohah: 80,
          kelancaran: 80,
        }
      )
    );
    expect(ujianSaliha.status).toBe(201);
    const uSalihaData = (await ujianSaliha.json()).data;
    expect(uSalihaData.nilaiTotal).toBe(80);
    expect(uSalihaData.statusLulus).toBe("TIDAK_LULUS"); // Karena KKM 85

    const pemb = await pembelajaranPost(
      await authedReq(
        "http://localhost:3000/api/keagamaan/takhossus/pembelajaran",
        "POST",
        users.TIM_KEAGAMAAN,
        {
          siswaId: siswaFatimahId,
          tanggal: "2026-11-26",
          formatifHarian: 90,
          sumatifHarian: 80,
          progresBacaan: 85,
        }
      )
    );
    expect(pemb.status).toBe(201);
    const pembData = (await pemb.json()).data;
    expect(pembData.nilaiTotalPembelajaran).toBe(85);

    const uTakhossus = await ujianTakhossusPost(
      await authedReq(
        "http://localhost:3000/api/keagamaan/takhossus/ujian",
        "POST",
        users.TIM_KEAGAMAAN,
        {
          siswaId: siswaFatimahId,
          tanggal: "2026-11-26",
          hafalanSurat: 90,
          hafalanDoa: 85,
          materiTakhossus: 80,
        }
      )
    );
    expect(uTakhossus.status).toBe(201);
    const uTakData = (await uTakhossus.json()).data;
    expect(uTakData.statusLulus).toBe("LULUS");

    // Pulihkan KKM Saliha ke default 75 dan hapus data uji
    await kriteriaPut(
      await authedReq("http://localhost:3000/api/konfigurasi/tahfiz", "PUT", users.TU_UMUM, {
        program: "SALIHA",
        bobotTajwid: 25,
        bobotTahfiz: 35,
        bobotFashohah: 20,
        bobotKelancaran: 20,
        nilaiMinimumLulus: 75,
      })
    );
    await prisma.ujianTahfizSaliha.delete({ where: { id: uSalihaData.id } });
    await prisma.nilaiPembelajaranTakhossus.delete({ where: { id: pembData.id } });
    await prisma.ujianTakhossus.delete({ where: { id: uTakData.id } });
  });
});
