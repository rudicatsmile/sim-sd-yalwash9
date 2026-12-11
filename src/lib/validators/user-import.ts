import { z } from "zod";
import { PERAN_VALUES } from "@/lib/validators/fase1";

export const DEFAULT_IMPORT_USER_PASSWORD = "Password123!";
export const DEFAULT_IMPORT_USER_ROLE = "ORANG_TUA" as const;

export interface UserTemplateColumn {
  header: string;
  key: string;
  width: number;
  required: boolean;
  description: string;
  example: string;
  isText?: boolean;
}

export const USER_IMPORT_COLUMNS: UserTemplateColumn[] = [
  {
    header: "Username",
    key: "username",
    width: 22,
    required: true,
    description: "Username login unik (huruf, angka, titik, _ atau -, min. 3 karakter).",
    example: "wali.ahmad",
    isText: true,
  },
  {
    header: "Nama Lengkap",
    key: "nama",
    width: 28,
    required: true,
    description: "Nama lengkap pengguna / orang tua (min. 2 karakter).",
    example: "Bapak Abdullah",
  },
  {
    header: "No. WhatsApp",
    key: "kontak",
    width: 18,
    required: false,
    description: "Opsional. Nomor HP/WhatsApp aktif (contoh: 081234567890).",
    example: "081234567890",
    isText: true,
  },
  {
    header: "Peran",
    key: "peran",
    width: 18,
    required: false,
    description:
      "Opsional. Default ORANG_TUA jika dikosongkan. Pilihan: ORANG_TUA, GURU_KELAS, GURU_BIDANG, TU_UMUM, TU_KEUANGAN, TIM_KEAGAMAAN.",
    example: "ORANG_TUA",
  },
  {
    header: "Kata Sandi",
    key: "password",
    width: 18,
    required: false,
    description: `Opsional. Min. 8 karakter. Jika dikosongkan otomatis memakai "${DEFAULT_IMPORT_USER_PASSWORD}".`,
    example: DEFAULT_IMPORT_USER_PASSWORD,
    isText: true,
  },
  {
    header: "Persetujuan WA",
    key: "wa_consent",
    width: 16,
    required: false,
    description: "Opsional. Isi Ya atau Tidak (default Tidak).",
    example: "Ya",
  },
  {
    header: "NIS Siswa",
    key: "nis_siswa",
    width: 20,
    required: false,
    description:
      "Opsional (khusus ORANG_TUA). Jika diisi, akun otomatis ditautkan ke siswa ber-NIS tersebut (pisah koma jika >1 anak).",
    example: "2026001",
    isText: true,
  },
  {
    header: "Hubungan",
    key: "hubungan",
    width: 14,
    required: false,
    description: "Opsional bila NIS Siswa diisi: AYAH, IBU, atau WALI (default WALI).",
    example: "AYAH",
  },
];

export function normalizeUserPeran(raw: string): (typeof PERAN_VALUES)[number] | null {
  const clean = raw.trim().toUpperCase().replace(/[\s-]+/g, "_");
  if (!clean) return DEFAULT_IMPORT_USER_ROLE;
  if ((PERAN_VALUES as readonly string[]).includes(clean)) {
    return clean as (typeof PERAN_VALUES)[number];
  }
  if (clean === "ORTU" || clean === "WALI" || clean === "WALI_MURID") {
    return "ORANG_TUA";
  }
  return null;
}

export function normalizeWaConsent(raw: string): boolean {
  const clean = raw.trim().toLowerCase();
  return ["ya", "yes", "true", "1", "setuju", "y"].includes(clean);
}

export function normalizeHubunganWali(raw: string): "AYAH" | "IBU" | "WALI" | null {
  const clean = raw.trim().toUpperCase();
  if (!clean) return "WALI";
  if (clean === "AYAH" || clean === "IBU" || clean === "WALI") {
    return clean;
  }
  return null;
}

export function parseNisList(raw: string): string[] {
  if (!raw.trim()) return [];
  return Array.from(
    new Set(
      raw
        .split(/[,;|]+/)
        .map((s) => s.trim())
        .filter(Boolean)
    )
  );
}

export const userImportRowSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, "Username minimal 3 karakter.")
    .max(64, "Username maksimal 64 karakter.")
    .regex(
      /^[a-zA-Z0-9._-]+$/,
      "Username hanya boleh huruf, angka, titik, garis bawah, atau hubung."
    ),
  nama: z.string().trim().min(2, "Nama lengkap wajib diisi (min. 2 karakter).").max(120),
  kontak: z.string().trim().max(32, "Nomor kontak maksimal 32 karakter.").optional().default(""),
  peran: z.enum(PERAN_VALUES, { message: "Peran tidak valid." }),
  password: z
    .string()
    .min(8, "Kata sandi minimal 8 karakter.")
    .max(100, "Kata sandi maksimal 100 karakter."),
  waConsent: z.boolean().default(false),
});
