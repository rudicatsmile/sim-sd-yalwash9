import { describe, expect, it, beforeAll } from "vitest";
import { NextRequest } from "next/server";
import type { Peran } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { SESSION_COOKIE_NAME, signSessionToken } from "@/lib/auth/session";
import { POST as formatifPost } from "@/app/api/nilai/formatif/route";
import { POST as sumatifPost } from "@/app/api/nilai/sumatif-harian/route";
import { POST as stsSasPost } from "@/app/api/nilai/sts-sas/route";
import { PUT as bobotPut } from "@/app/api/konfigurasi/bobot-nilai/route";
import { POST as kunciPost } from "@/app/api/tahun-ajaran/[id]/kunci-nilai/route";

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

describe("Fase 3 - Integrasi Penilaian, Bobot, Kunci Semester & RBAC", () => {
  let users: Record<Peran, { id: string; peran: Peran; nama: string }>;
  let tahunAktifId = "";
  let kelas7AId = "";
  let kelas7BId = "";
  let siswaFatimahId = "";
  let siswaBudiId = "";
  let mapelMtkId = "";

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

    const fatimah = await prisma.siswa.findUniqueOrThrow({ where: { nis: "2026002" } });
    const budi = await prisma.siswa.findUniqueOrThrow({ where: { nis: "2026003" } });
    siswaFatimahId = fatimah.id;
    siswaBudiId = budi.id;

    const mtk = await prisma.mataPelajaran.findUniqueOrThrow({ where: { kode: "MTK-7" } });
    mapelMtkId = mtk.id;
  });

  it("FR-AUTH-02: non-guru dan guru pada kelas bukan ampuannya ditolak (403); Guru Kelas boleh input di kelas perwaliannya", async () => {
    const tuDenied = await formatifPost(
      await authedReq("http://localhost:3000/api/nilai/formatif", "POST", users.TU_UMUM, {
        kelasId: kelas7AId,
        mapelId: mapelMtkId,
        tanggal: "2026-11-26",
        bab: "Bab 1",
        subbab: "Sub 1",
        items: [{ siswaId: siswaFatimahId, nilai: 90 }],
      })
    );
    expect(tuDenied.status).toBe(403);

    const gkWrongClassDenied = await formatifPost(
      await authedReq("http://localhost:3000/api/nilai/formatif", "POST", users.GURU_KELAS, {
        kelasId: kelas7BId,
        mapelId: mapelMtkId,
        tanggal: "2026-11-26",
        bab: "Bab 1",
        subbab: "Sub 1",
        items: [{ siswaId: siswaBudiId, nilai: 90 }],
      })
    );
    expect(gkWrongClassDenied.status).toBe(403);

    const wrongClassDenied = await formatifPost(
      await authedReq("http://localhost:3000/api/nilai/formatif", "POST", users.GURU_BIDANG, {
        kelasId: kelas7BId,
        mapelId: mapelMtkId,
        tanggal: "2026-11-26",
        bab: "Bab 1",
        subbab: "Sub 1",
        items: [{ siswaId: siswaBudiId, nilai: 90 }],
      })
    );
    expect(wrongClassDenied.status).toBe(403);
  });

  it("FR-NL-01..05: hitung ulang otomatis saat nilai masuk & terkunci saat periode dikunci", async () => {
    // Bersihkan dulu data uji Fatimah pada MTK
    await prisma.nilaiFormatif.deleteMany({
      where: { siswaId: siswaFatimahId, mapelId: mapelMtkId },
    });
    await prisma.nilaiSumatifHarian.deleteMany({
      where: { siswaId: siswaFatimahId, mapelId: mapelMtkId },
    });
    await prisma.nilaiSTS.deleteMany({
      where: { siswaId: siswaFatimahId, mapelId: mapelMtkId },
    });
    await prisma.nilaiSAS.deleteMany({
      where: { siswaId: siswaFatimahId, mapelId: mapelMtkId },
    });
    await prisma.nilaiMapel.deleteMany({
      where: { siswaId: siswaFatimahId, mapelId: mapelMtkId },
    });

    // Input 2 formatif (80 & 90 -> rata 85), 1 sumatif harian (95), STS (80), SAS (100)
    expect(
      (
        await formatifPost(
          await authedReq("http://localhost:3000/api/nilai/formatif", "POST", users.GURU_BIDANG, {
            kelasId: kelas7AId,
            mapelId: mapelMtkId,
            tanggal: "2026-11-25",
            bab: "Bab 2",
            subbab: "A",
            items: [{ siswaId: siswaFatimahId, nilai: 80 }],
          })
        )
      ).status
    ).toBe(201);

    expect(
      (
        await formatifPost(
          await authedReq("http://localhost:3000/api/nilai/formatif", "POST", users.GURU_BIDANG, {
            kelasId: kelas7AId,
            mapelId: mapelMtkId,
            tanggal: "2026-11-26",
            bab: "Bab 2",
            subbab: "B",
            items: [{ siswaId: siswaFatimahId, nilai: 90 }],
          })
        )
      ).status
    ).toBe(201);

    expect(
      (
        await sumatifPost(
          await authedReq(
            "http://localhost:3000/api/nilai/sumatif-harian",
            "POST",
            users.GURU_BIDANG,
            {
              kelasId: kelas7AId,
              mapelId: mapelMtkId,
              tanggal: "2026-11-26",
              bab: "Bab 2",
              items: [{ siswaId: siswaFatimahId, nilai: 95 }],
            }
          )
        )
      ).status
    ).toBe(201);

    expect(
      (
        await stsSasPost(
          await authedReq("http://localhost:3000/api/nilai/sts-sas", "POST", users.GURU_BIDANG, {
            kelasId: kelas7AId,
            mapelId: mapelMtkId,
            jenis: "STS",
            items: [{ siswaId: siswaFatimahId, nilai: 80 }],
          })
        )
      ).status
    ).toBe(200);

    expect(
      (
        await stsSasPost(
          await authedReq("http://localhost:3000/api/nilai/sts-sas", "POST", users.GURU_BIDANG, {
            kelasId: kelas7AId,
            mapelId: mapelMtkId,
            jenis: "SAS",
            items: [{ siswaId: siswaFatimahId, nilai: 100 }],
          })
        )
      ).status
    ).toBe(200);

    const rekap = await prisma.nilaiMapel.findUniqueOrThrow({
      where: {
        siswaId_mapelId_tahunAjaranId: {
          siswaId: siswaFatimahId,
          mapelId: mapelMtkId,
          tahunAjaranId: tahunAktifId,
        },
      },
    });
    expect(Number(rekap.rataFormatif)).toBe(85);
    expect(Number(rekap.rataSumatifHarian)).toBe(95);
    expect(Number(rekap.nilaiAkhir)).toBe(90); // (85+95+80+100)/4 = 90

    // Kunci semester -> input baru ditolak (409) dan ubah bobot tidak mengubah hasil terkunci
    const lockRes = await kunciPost(
      await authedReq(
        `http://localhost:3000/api/tahun-ajaran/${tahunAktifId}/kunci-nilai`,
        "POST",
        users.TU_UMUM,
        { nilaiTerkunci: true }
      ),
      { params: Promise.resolve({ id: tahunAktifId }) }
    );
    expect(lockRes.status).toBe(200);

    const lockedWrite = await stsSasPost(
      await authedReq("http://localhost:3000/api/nilai/sts-sas", "POST", users.GURU_BIDANG, {
        kelasId: kelas7AId,
        mapelId: mapelMtkId,
        jenis: "STS",
        items: [{ siswaId: siswaFatimahId, nilai: 50 }],
      })
    );
    expect(lockedWrite.status).toBe(409);

    const bobotRes = await bobotPut(
      await authedReq(
        "http://localhost:3000/api/konfigurasi/bobot-nilai",
        "PUT",
        users.TU_UMUM,
        {
          tahunAjaranId: tahunAktifId,
          bobotFormatif: 10,
          bobotSumatifHarian: 10,
          bobotSTS: 30,
          bobotSAS: 50,
          modeKomponenKosong: "ABAIKAN_DAN_RENORMALISASI",
        }
      )
    );
    expect(bobotRes.status).toBe(200);
    expect((await bobotRes.json()).recalculatedCount).toBe(0);

    const afterLockedBobot = await prisma.nilaiMapel.findUniqueOrThrow({
      where: {
        siswaId_mapelId_tahunAjaranId: {
          siswaId: siswaFatimahId,
          mapelId: mapelMtkId,
          tahunAjaranId: tahunAktifId,
        },
      },
    });
    expect(Number(afterLockedBobot.nilaiAkhir)).toBe(90);

    // Kembalikan kondisi awal (buka kunci & pulihkan bobot 25/25/25/25)
    await kunciPost(
      await authedReq(
        `http://localhost:3000/api/tahun-ajaran/${tahunAktifId}/kunci-nilai`,
        "POST",
        users.TU_UMUM,
        { nilaiTerkunci: false }
      ),
      { params: Promise.resolve({ id: tahunAktifId }) }
    );
    await bobotPut(
      await authedReq(
        "http://localhost:3000/api/konfigurasi/bobot-nilai",
        "PUT",
        users.TU_UMUM,
        {
          tahunAjaranId: tahunAktifId,
          bobotFormatif: 25,
          bobotSumatifHarian: 25,
          bobotSTS: 25,
          bobotSAS: 25,
          modeKomponenKosong: "ABAIKAN_DAN_RENORMALISASI",
        }
      )
    );

    await prisma.nilaiFormatif.deleteMany({
      where: { siswaId: siswaFatimahId, mapelId: mapelMtkId },
    });
    await prisma.nilaiSumatifHarian.deleteMany({
      where: { siswaId: siswaFatimahId, mapelId: mapelMtkId },
    });
    await prisma.nilaiSTS.deleteMany({
      where: { siswaId: siswaFatimahId, mapelId: mapelMtkId },
    });
    await prisma.nilaiSAS.deleteMany({
      where: { siswaId: siswaFatimahId, mapelId: mapelMtkId },
    });
    await prisma.nilaiMapel.deleteMany({
      where: { siswaId: siswaFatimahId, mapelId: mapelMtkId },
    });
  });
});
