import { NextResponse, type NextRequest } from "next/server";
import ExcelJS from "exceljs";
import { Readable } from "stream";
import type { HubunganWali, Peran } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { requireApiAuth } from "@/lib/rbac/guard";
import { hashPassword } from "@/lib/auth/password";
import { writeAuditLog } from "@/lib/audit/audit";
import { normalizeImportHeader } from "@/lib/validators/siswa-import";
import {
  DEFAULT_IMPORT_USER_PASSWORD,
  normalizeHubunganWali,
  normalizeUserPeran,
  normalizeWaConsent,
  parseNisList,
  userImportRowSchema,
} from "@/lib/validators/user-import";

export interface UserImportFailedRow {
  baris: number;
  username: string;
  nama: string;
  alasan: string;
}

function cellToString(val: ExcelJS.CellValue): string {
  if (val === null || val === undefined) return "";
  if (val instanceof Date) {
    return val.toISOString().slice(0, 10);
  }
  if (typeof val === "object" && "text" in val) {
    return String(val.text ?? "").trim();
  }
  if (typeof val === "object" && "result" in val) {
    return String(val.result ?? "").trim();
  }
  return String(val).trim();
}

export async function POST(req: NextRequest) {
  const auth = await requireApiAuth(req, ["TU_UMUM", "SUPER_ADMIN"]);
  if ("error" in auth) return auth.error;

  const formData = await req.formData().catch(() => null);
  const file = formData?.get("file");

  if (!(file instanceof File)) {
    return NextResponse.json(
      { error: "Berkas CSV atau Excel (.xlsx) wajib diunggah." },
      { status: 400 }
    );
  }

  const filename = file.name.toLowerCase();
  if (filename.endsWith(".xls")) {
    return NextResponse.json(
      {
        error:
          "Format Excel .xls lama tidak didukung langsung. Silakan buka di Excel lalu Save As sebagai .xlsx atau .csv.",
      },
      { status: 400 }
    );
  }
  if (!filename.endsWith(".csv") && !filename.endsWith(".xlsx")) {
    return NextResponse.json(
      { error: "Format berkas tidak didukung. Gunakan .csv atau .xlsx." },
      { status: 400 }
    );
  }

  const arrayBuffer = await file.arrayBuffer();
  const workbook = new ExcelJS.Workbook();

  try {
    if (filename.endsWith(".csv")) {
      const text = new TextDecoder("utf-8").decode(arrayBuffer).replace(/^\uFEFF/, "");
      await workbook.csv.read(Readable.from([text]));
    } else {
      await workbook.xlsx.load(arrayBuffer);
    }
  } catch {
    return NextResponse.json(
      { error: "Gagal membaca isi berkas. Pastikan format CSV/Excel (.xlsx) valid." },
      { status: 400 }
    );
  }

  const worksheet = workbook.worksheets[0];
  if (!worksheet || worksheet.rowCount < 2) {
    return NextResponse.json(
      { error: "Berkas kosong atau tidak memiliki baris data." },
      { status: 400 }
    );
  }

  const headerRow = worksheet.getRow(1);
  const colIndexByKey = new Map<string, number>();
  headerRow.eachCell((cell, colNumber) => {
    const key = normalizeImportHeader(cellToString(cell.value));
    if (key) colIndexByKey.set(key, colNumber);
  });

  const [existingUsers, allStudents] = await Promise.all([
    prisma.user.findMany({ select: { username: true } }),
    prisma.siswa.findMany({ select: { id: true, nis: true } }),
  ]);
  const seenUsernames = new Set(existingUsers.map((u) => u.username.trim().toLowerCase()));
  const siswaIdByNis = new Map(allStudents.map((s) => [s.nis.trim(), s.id]));

  const validRows: Array<{
    username: string;
    nama: string;
    kontak: string | null;
    peran: Peran;
    password: string;
    waConsent: boolean;
    siswaIds: string[];
    hubungan: HubunganWali;
  }> = [];
  const barisGagal: UserImportFailedRow[] = [];

  for (let r = 2; r <= worksheet.rowCount; r++) {
    const row = worksheet.getRow(r);
    const getVal = (...aliases: string[]) => {
      for (const alias of aliases) {
        const idx = colIndexByKey.get(alias);
        if (idx) {
          const val = cellToString(row.getCell(idx).value);
          if (val) return val;
        }
      }
      return "";
    };

    const username = getVal("username", "user_name");
    const nama = getVal("nama_lengkap", "nama", "nama_pengguna");
    const kontak = getVal("no_whatsapp", "whatsapp", "no_wa", "kontak", "no_hp");
    const rawPeran = getVal("peran", "role");
    const password = getVal("kata_sandi", "password", "sandi") || DEFAULT_IMPORT_USER_PASSWORD;
    const rawWaConsent = getVal("persetujuan_wa", "wa_consent", "izin_wa");
    const rawNisSiswa = getVal("nis_siswa", "nis");
    const rawHubungan = getVal("hubungan", "relasi");

    // Lewati baris kosong sepenuhnya
    if (!username && !nama && !kontak && !rawNisSiswa) continue;

    const peran = normalizeUserPeran(rawPeran);
    if (!peran) {
      barisGagal.push({
        baris: r,
        username,
        nama,
        alasan: `Peran "${rawPeran}" tidak dikenal.`,
      });
      continue;
    }

    if (auth.user.peran === "TU_UMUM" && peran === "SUPER_ADMIN") {
      barisGagal.push({
        baris: r,
        username,
        nama,
        alasan: "Hanya Super Admin yang berwenang membuat akun SUPER_ADMIN.",
      });
      continue;
    }

    const hubungan = normalizeHubunganWali(rawHubungan);
    if (!hubungan) {
      barisGagal.push({
        baris: r,
        username,
        nama,
        alasan: `Hubungan wali "${rawHubungan}" tidak valid (gunakan AYAH, IBU, atau WALI).`,
      });
      continue;
    }

    const nisList = parseNisList(rawNisSiswa);
    if (nisList.length > 0 && peran !== "ORANG_TUA") {
      barisGagal.push({
        baris: r,
        username,
        nama,
        alasan: `NIS Siswa hanya dapat diisi untuk peran ORANG_TUA (terdeteksi ${peran}).`,
      });
      continue;
    }

    const siswaIds: string[] = [];
    let missingNis: string | null = null;
    for (const nis of nisList) {
      const sid = siswaIdByNis.get(nis);
      if (!sid) {
        missingNis = nis;
        break;
      }
      siswaIds.push(sid);
    }
    if (missingNis) {
      barisGagal.push({
        baris: r,
        username,
        nama,
        alasan: `NIS Siswa "${missingNis}" tidak ditemukan di data master siswa.`,
      });
      continue;
    }

    const waConsent = normalizeWaConsent(rawWaConsent);
    const parsed = userImportRowSchema.safeParse({
      username,
      nama,
      kontak,
      peran,
      password,
      waConsent,
    });

    if (!parsed.success) {
      barisGagal.push({
        baris: r,
        username,
        nama,
        alasan: parsed.error.issues.map((i) => i.message).join("; "),
      });
      continue;
    }

    const unameLower = parsed.data.username.toLowerCase();
    if (seenUsernames.has(unameLower)) {
      barisGagal.push({
        baris: r,
        username: parsed.data.username,
        nama: parsed.data.nama,
        alasan: `Duplikat username "${parsed.data.username}".`,
      });
      continue;
    }
    seenUsernames.add(unameLower);

    validRows.push({
      username: parsed.data.username,
      nama: parsed.data.nama,
      kontak: parsed.data.kontak || null,
      peran: parsed.data.peran,
      password: parsed.data.password,
      waConsent: parsed.data.waConsent,
      siswaIds,
      hubungan,
    });
  }

  let relasiCount = 0;
  if (validRows.length > 0) {
    // Cache hash kata sandi yang sama (terutama kata sandi bawaan) agar impor massal cepat
    const passwordHashCache = new Map<string, string>();
    const prepared = await Promise.all(
      validRows.map(async (row) => {
        let passwordHash = passwordHashCache.get(row.password);
        if (!passwordHash) {
          passwordHash = await hashPassword(row.password);
          passwordHashCache.set(row.password, passwordHash);
        }
        return { ...row, passwordHash };
      })
    );

    const now = new Date();
    await prisma.$transaction(async (tx) => {
      for (const row of prepared) {
        const createdUser = await tx.user.create({
          data: {
            username: row.username,
            nama: row.nama,
            kontak: row.kontak,
            peran: row.peran,
            passwordHash: row.passwordHash,
            waConsent: row.waConsent,
            waConsentAt: row.waConsent ? now : null,
          },
          select: { id: true },
        });

        if (row.siswaIds.length > 0) {
          await tx.relasiWaliSiswa.createMany({
            data: row.siswaIds.map((siswaId) => ({
              userId: createdUser.id,
              siswaId,
              hubungan: row.hubungan,
            })),
            skipDuplicates: true,
          });
          relasiCount += row.siswaIds.length;
        }
      }
    });

    await writeAuditLog({
      userId: auth.user.id,
      aksi: "IMPORT",
      entitas: "User",
      entitasId: file.name,
      nilaiSesudah: {
        berhasil: validRows.length,
        relasiTertaut: relasiCount,
        gagal: barisGagal.length,
      },
    });
  }

  return NextResponse.json({
    totalBaris: validRows.length + barisGagal.length,
    berhasilCount: validRows.length,
    relasiCount,
    gagalCount: barisGagal.length,
    barisGagal,
  });
}
