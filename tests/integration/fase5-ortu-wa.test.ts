import { describe, expect, it, beforeAll } from "vitest";
import { NextRequest } from "next/server";
import type { Peran } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { SESSION_COOKIE_NAME, signSessionToken } from "@/lib/auth/session";
import { GET as ortuDashboardGet } from "@/app/api/orang-tua/dashboard/route";
import { POST as tugasPost } from "@/app/api/tugas/route";
import { DELETE as tugasDelete } from "@/app/api/tugas/[id]/route";
import { processWhatsAppNotification } from "@/lib/queue/whatsapp-processor";
import { MockWhatsAppAdapter } from "@/lib/whatsapp/adapter";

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

describe("Fase 5 - Integrasi Dashboard Orang Tua & Antrean Notifikasi WA", () => {
  let ortuAhmad: { id: string; peran: Peran; nama: string };
  let guruBidang: { id: string; peran: Peran; nama: string };
  let guruKelas: { id: string; peran: Peran; nama: string };
  let siswaAhmadId = "";
  let siswaFatimahId = "";
  let siswaBudiId = "";
  let kelas7AId = "";
  let mapelMtkId = "";

  beforeAll(async () => {
    const uOrtu = await prisma.user.findUniqueOrThrow({ where: { username: "ortu_ahmad" } });
    const uGb = await prisma.user.findUniqueOrThrow({ where: { username: "guru_bidang_mtk" } });
    const uGk = await prisma.user.findUniqueOrThrow({ where: { username: "guru_kelas_7a" } });
    ortuAhmad = { id: uOrtu.id, peran: uOrtu.peran, nama: uOrtu.nama };
    guruBidang = { id: uGb.id, peran: uGb.peran, nama: uGb.nama };
    guruKelas = { id: uGk.id, peran: uGk.peran, nama: uGk.nama };

    const [ahmad, fatimah, budi, k7a, mtk] = await Promise.all([
      prisma.siswa.findUniqueOrThrow({ where: { nis: "2026001" } }),
      prisma.siswa.findUniqueOrThrow({ where: { nis: "2026002" } }),
      prisma.siswa.findUniqueOrThrow({ where: { nis: "2026003" } }),
      prisma.kelas.findFirstOrThrow({ where: { nama: "7A" } }),
      prisma.mataPelajaran.findUniqueOrThrow({ where: { kode: "MTK-7" } }),
    ]);

    siswaAhmadId = ahmad.id;
    siswaFatimahId = fatimah.id;
    siswaBudiId = budi.id;
    kelas7AId = k7a.id;
    mapelMtkId = mtk.id;
  });

  it("FR-OT-01..04: Orang Tua hanya melihat anak sendiri, pembayaran TERVALIDASI saja, dan mendukung pemilih anak", async () => {
    // Non-ORANG_TUA ditolak
    const nonOrtu = await ortuDashboardGet(
      await authedReq("http://localhost:3000/api/orang-tua/dashboard", "GET", guruKelas)
    );
    expect(nonOrtu.status).toBe(403);

    // Anak sendiri (Ahmad) -> sukses & hanya tampil pembayaran TERVALIDASI (Agustus 2026 berstatus LUNAS tidak boleh tampil!)
    const ahmadRes = await ortuDashboardGet(
      await authedReq(
        `http://localhost:3000/api/orang-tua/dashboard?siswaId=${siswaAhmadId}`,
        "GET",
        ortuAhmad
      )
    );
    expect(ahmadRes.status).toBe(200);
    const ahmadJson = (await ahmadRes.json()).data;
    expect(ahmadJson.siswa.nama).toBe("Ahmad Fauzan");
    expect(ahmadJson.anakList.length).toBeGreaterThanOrEqual(2);
    const periodes = ahmadJson.pembayaranTervalidasi.map(
      (p: { periode: string }) => p.periode
    );
    expect(periodes).toContain("Juli 2026");
    expect(periodes).not.toContain("Agustus 2026");

    // Ganti ke anak ke-2 (Fatimah) -> diizinkan
    const fatimahRes = await ortuDashboardGet(
      await authedReq(
        `http://localhost:3000/api/orang-tua/dashboard?siswaId=${siswaFatimahId}`,
        "GET",
        ortuAhmad
      )
    );
    expect(fatimahRes.status).toBe(200);
    expect((await fatimahRes.json()).data.siswa.nama).toBe("Fatimah Az-Zahra");

    // Siswa bukan anaknya (Budi) -> ditolak 403
    const budiDenied = await ortuDashboardGet(
      await authedReq(
        `http://localhost:3000/api/orang-tua/dashboard?siswaId=${siswaBudiId}`,
        "GET",
        ortuAhmad
      )
    );
    expect(budiDenied.status).toBe(403);
  });

  it("FR-WA-01..05: simpan tugas tidak gagal meski Redis offline, dan worker/processor mencatat messageId, retry, serta persetujuan", async () => {
    const res = await tugasPost(
      await authedReq("http://localhost:3000/api/tugas", "POST", guruBidang, {
        judul: "Tugas Uji WA Asinkron",
        kelasId: kelas7AId,
        mapelId: mapelMtkId,
        tenggat: "2026-12-05T12:00",
        instruksi: "Selesaikan soal uji notifikasi.",
      })
    );
    expect(res.status).toBe(201);
    const created = (await res.json()).data;

    // Pastikan catatan Notifikasi tercipta untuk wali siswa kelas 7A
    const notifs = await prisma.notifikasi.findMany({
      where: { tugasId: created.id },
    });
    expect(notifs.length).toBeGreaterThanOrEqual(1);

    // Proses notifikasi melalui adaptor mock -> status menjadi TERKIRIM dengan messageId
    const firstNotif = notifs[0];
    const processed = await processWhatsAppNotification(
      firstNotif.id,
      new MockWhatsAppAdapter(),
      1
    );
    expect(processed.status).toBe("TERKIRIM");
    expect(processed.messageId).toMatch(/^wamid\.mock_/);

    // Uji pengiriman tanpa persetujuan (waConsent = false) -> DIABAIKAN_TANPA_IZIN
    const unconsentedNotif = await prisma.notifikasi.create({
      data: {
        tipe: "TUGAS",
        tugasId: created.id,
        siswaId: siswaAhmadId,
        penerimaUserId: ortuAhmad.id,
        nomorTujuan: "6281200000006",
        persetujuanSnapshot: false,
        payloadJson: { fallbackText: "Test" },
        status: "MENUNGGU",
      },
    });
    const skipped = await processWhatsAppNotification(
      unconsentedNotif.id,
      new MockWhatsAppAdapter(),
      1
    );
    expect(skipped.status).toBe("DIABAIKAN_TANPA_IZIN");

    // Uji kegagalan hingga batas retry -> status GAGAL
    const failNotif = await prisma.notifikasi.create({
      data: {
        tipe: "TUGAS",
        tugasId: created.id,
        siswaId: siswaAhmadId,
        penerimaUserId: ortuAhmad.id,
        nomorTujuan: "6281200000000",
        persetujuanSnapshot: true,
        payloadJson: { fallbackText: "Test fail" },
        status: "MENUNGGU",
      },
    });
    await expect(
      processWhatsAppNotification(failNotif.id, new MockWhatsAppAdapter(), 3)
    ).rejects.toThrow();
    const afterFail = await prisma.notifikasi.findUniqueOrThrow({
      where: { id: failNotif.id },
    });
    expect(afterFail.status).toBe("GAGAL");
    expect(afterFail.jumlahPercobaan).toBe(3);

    // Bersihkan data uji
    await prisma.notifikasi.deleteMany({ where: { tugasId: created.id } });
    await tugasDelete(
      await authedReq(`http://localhost:3000/api/tugas/${created.id}`, "DELETE", guruBidang),
      { params: Promise.resolve({ id: created.id }) }
    );
  });
});
