import { NextResponse, type NextRequest } from "next/server";
import ExcelJS from "exceljs";
import { Readable } from "stream";
import { prisma } from "@/lib/db/prisma";
import { requireApiAuth } from "@/lib/rbac/guard";
import { writeAuditLog } from "@/lib/audit/audit";
import { getActiveKelasOptionsForActiveTahun } from "@/lib/config/jenjang";
import { formatKelasShortLabel } from "@/lib/config/kelas-label";
import {
  DEFAULT_IMPORT_ALAMAT,
  DEFAULT_IMPORT_TEMPAT_LAHIR,
  normalizeImportHeader,
  normalizeJenisKelamin,
  normalizeTanggalLahir,
  siswaImportRowSchema,
} from "@/lib/validators/siswa-import";

export interface ImportFailedRow {
  baris: number;
  nis: string;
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
  const auth = await requireApiAuth(req, ["TU_UMUM"]);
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
      { error: "Gagal membaca isi berkas. Pastikan format CSV/Excel valid." },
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

  const activeKelasList = await getActiveKelasOptionsForActiveTahun({ sync: true });
  const kelasByName = new Map<string, string>();
  for (const k of activeKelasList) {
    kelasByName.set(k.nama.trim().toLowerCase(), k.id);
    kelasByName.set(formatKelasShortLabel(k.nama).trim().toLowerCase(), k.id);
    if (k.jenjangNama?.trim()) {
      const key = k.jenjangNama.trim().toLowerCase();
      if (!kelasByName.has(key)) {
        kelasByName.set(key, k.id);
      }
    }
  }

  const existingStudents = await prisma.siswa.findMany({
    select: { nis: true, nisn: true },
  });
  const seenNis = new Set(existingStudents.map((s) => s.nis));
  const seenNisn = new Set(existingStudents.map((s) => s.nisn));

  const validRows: Array<{
    nis: string;
    nisn: string;
    nama: string;
    jenisKelamin: "L" | "P";
    tempatLahir: string;
    tanggalLahir: Date;
    alamat: string;
    namaAyah: string;
    namaIbu: string;
    kelasId: string | null;
  }> = [];
  const barisGagal: ImportFailedRow[] = [];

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

    const nis = getVal("nis");
    const nisn = getVal("nisn");
    const nama = getVal("nama_siswa", "nama");
    const rawJenisKelamin = getVal("l_p", "lp", "jenis_kelamin", "jk");
    const jenisKelamin = normalizeJenisKelamin(rawJenisKelamin) ?? "";
    const tempatLahir = getVal("tempat_lahir") || DEFAULT_IMPORT_TEMPAT_LAHIR;
    const rawTanggalLahir = getVal("tanggal_lahir", "tgl_lahir");
    const tanggalLahir = normalizeTanggalLahir(rawTanggalLahir);
    const alamat = getVal("alamat") || DEFAULT_IMPORT_ALAMAT;
    const namaAyah = getVal("nama_ayah", "ayah");
    const namaIbu = getVal("nama_ibu", "ibu");
    const kelasNama = getVal("kelas", "nama_kelas");

    // Lewati baris yang sepenuhnya kosong
    if (!nis && !nisn && !nama) continue;

    if (!tanggalLahir) {
      barisGagal.push({
        baris: r,
        nis,
        nama,
        alasan: `Format tanggal lahir "${rawTanggalLahir}" tidak valid (gunakan YYYY-MM-DD atau DD/MM/YYYY).`,
      });
      continue;
    }

    let kelasId: string | null = null;
    if (kelasNama) {
      const foundKelasId = kelasByName.get(kelasNama.toLowerCase());
      if (!foundKelasId) {
        barisGagal.push({
          baris: r,
          nis,
          nama,
          alasan: `Kelas "${kelasNama}" tidak ditemukan pada jenjang aktif tahun ajaran ini.`,
        });
        continue;
      }
      kelasId = foundKelasId;
    }

    const parsed = siswaImportRowSchema.safeParse({
      nis,
      nisn,
      nama,
      jenisKelamin,
      tempatLahir,
      tanggalLahir,
      alamat,
      namaAyah,
      namaIbu,
      kelasId,
    });

    if (!parsed.success) {
      barisGagal.push({
        baris: r,
        nis,
        nama,
        alasan: parsed.error.issues.map((i) => i.message).join("; "),
      });
      continue;
    }

    if (seenNis.has(parsed.data.nis)) {
      barisGagal.push({
        baris: r,
        nis: parsed.data.nis,
        nama: parsed.data.nama,
        alasan: `Duplikat NIS "${parsed.data.nis}".`,
      });
      continue;
    }

    if (seenNisn.has(parsed.data.nisn)) {
      barisGagal.push({
        baris: r,
        nis: parsed.data.nis,
        nama: parsed.data.nama,
        alasan: `Duplikat NISN "${parsed.data.nisn}".`,
      });
      continue;
    }

    seenNis.add(parsed.data.nis);
    seenNisn.add(parsed.data.nisn);

    validRows.push({
      nis: parsed.data.nis,
      nisn: parsed.data.nisn,
      nama: parsed.data.nama,
      jenisKelamin: parsed.data.jenisKelamin,
      tempatLahir: parsed.data.tempatLahir,
      tanggalLahir: new Date(parsed.data.tanggalLahir),
      alamat: parsed.data.alamat,
      namaAyah: parsed.data.namaAyah,
      namaIbu: parsed.data.namaIbu,
      kelasId,
    });
  }

  if (validRows.length > 0) {
    await prisma.siswa.createMany({ data: validRows });
    await writeAuditLog({
      userId: auth.user.id,
      aksi: "IMPORT",
      entitas: "Siswa",
      entitasId: file.name,
      nilaiSesudah: {
        berhasil: validRows.length,
        gagal: barisGagal.length,
      },
    });
  }

  return NextResponse.json({
    totalBaris: validRows.length + barisGagal.length,
    berhasilCount: validRows.length,
    gagalCount: barisGagal.length,
    barisGagal,
  });
}
