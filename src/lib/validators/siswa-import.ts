import { z } from "zod";

export const DEFAULT_IMPORT_TEMPAT_LAHIR = "-";
export const DEFAULT_IMPORT_TANGGAL_LAHIR = "2015-01-01";
export const DEFAULT_IMPORT_ALAMAT = "-";

export interface SiswaTemplateColumn {
  header: string;
  key: string;
  width: number;
  required: boolean;
  description: string;
  example: string;
  isText?: boolean;
}

export const SISWA_IMPORT_COLUMNS: SiswaTemplateColumn[] = [
  {
    header: "NIS",
    key: "nis",
    width: 16,
    required: true,
    description: "Nomor Induk Siswa (unik, wajib diisi).",
    example: "2026001",
    isText: true,
  },
  {
    header: "NISN",
    key: "nisn",
    width: 18,
    required: true,
    description: "Nomor Induk Siswa Nasional (unik, wajib diisi).",
    example: "0091234567",
    isText: true,
  },
  {
    header: "Nama Siswa",
    key: "nama",
    width: 28,
    required: true,
    description: "Nama lengkap siswa (minimal 2 karakter, wajib diisi).",
    example: "Ahmad Fauzan",
  },
  {
    header: "L/P",
    key: "jenis_kelamin",
    width: 12,
    required: true,
    description: "Jenis kelamin: isi L (atau Laki-laki) / P (atau Perempuan).",
    example: "L",
  },
  {
    header: "Kelas",
    key: "kelas",
    width: 16,
    required: false,
    description: "Nama kelas aktif (misal: 1 atau Kelas 1). Boleh dikosongkan.",
    example: "1",
    isText: true,
  },
  {
    header: "Nama Ayah",
    key: "nama_ayah",
    width: 24,
    required: true,
    description: "Nama ayah kandung/wali (wajib diisi).",
    example: "Abdullah",
  },
  {
    header: "Nama Ibu",
    key: "nama_ibu",
    width: 24,
    required: true,
    description: "Nama ibu kandung (wajib diisi).",
    example: "Khadijah",
  },
  {
    header: "Tempat Lahir",
    key: "tempat_lahir",
    width: 20,
    required: false,
    description: "Opsional. Jika dikosongkan akan diisi '-' untuk dilengkapi nanti.",
    example: "Bandung",
  },
  {
    header: "Tanggal Lahir",
    key: "tanggal_lahir",
    width: 18,
    required: false,
    description: "Opsional. Format YYYY-MM-DD atau DD/MM/YYYY (misal 2015-05-12).",
    example: "2015-05-12",
    isText: true,
  },
  {
    header: "Alamat",
    key: "alamat",
    width: 34,
    required: false,
    description: "Opsional. Jika dikosongkan akan diisi '-' untuk dilengkapi nanti.",
    example: "Jl. Pesantren No. 10",
  },
];

export function normalizeImportHeader(h: string): string {
  return h
    .trim()
    .toLowerCase()
    .replace(/[\/\-]+/g, "_")
    .replace(/\s+/g, "_")
    .replace(/[^a-z0-9_]/g, "")
    .replace(/^_+|_+$/g, "");
}

export function normalizeJenisKelamin(raw: string): "L" | "P" | null {
  const clean = raw.trim().toUpperCase().replace(/[^A-Z]/g, "");
  if (!clean) return null;
  if (clean === "L" || clean === "LK" || clean === "LAKILAKI" || clean === "PRIA") {
    return "L";
  }
  if (clean === "P" || clean === "PR" || clean === "PEREMPUAN" || clean === "WANITA") {
    return "P";
  }
  return null;
}

export function normalizeTanggalLahir(raw: string): string | null {
  const clean = raw.trim();
  if (!clean) return DEFAULT_IMPORT_TANGGAL_LAHIR;

  const isoMatch = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/.exec(clean);
  if (isoMatch) {
    const [, y, m, d] = isoMatch;
    const candidate = `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`;
    const parsed = new Date(`${candidate}T00:00:00.000Z`);
    if (!Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === candidate) {
      return candidate;
    }
    return null;
  }

  const dmyMatch = /^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/.exec(clean);
  if (dmyMatch) {
    const [, d, m, y] = dmyMatch;
    const candidate = `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`;
    const parsed = new Date(`${candidate}T00:00:00.000Z`);
    if (!Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === candidate) {
      return candidate;
    }
    return null;
  }

  const fallback = Date.parse(clean);
  if (!Number.isNaN(fallback)) {
    return new Date(fallback).toISOString().slice(0, 10);
  }
  return null;
}

export const siswaImportRowSchema = z.object({
  nis: z.string().trim().min(1, "NIS wajib diisi.").max(32),
  nisn: z.string().trim().min(1, "NISN wajib diisi.").max(32),
  nama: z.string().trim().min(2, "Nama siswa wajib diisi (min. 2 karakter).").max(120),
  jenisKelamin: z.enum(["L", "P"], {
    message: "Kolom L/P harus diisi L (Laki-laki) atau P (Perempuan).",
  }),
  tempatLahir: z
    .string()
    .trim()
    .max(80)
    .transform((v) => v || DEFAULT_IMPORT_TEMPAT_LAHIR),
  tanggalLahir: z.string().refine((v) => !Number.isNaN(Date.parse(v)), {
    message: "Format tanggal lahir tidak valid (gunakan YYYY-MM-DD atau DD/MM/YYYY).",
  }),
  alamat: z
    .string()
    .trim()
    .transform((v) => v || DEFAULT_IMPORT_ALAMAT),
  namaAyah: z.string().trim().min(2, "Nama ayah wajib diisi (min. 2 karakter).").max(120),
  namaIbu: z.string().trim().min(2, "Nama ibu wajib diisi (min. 2 karakter).").max(120),
  kelasId: z.string().optional().nullable(),
});
