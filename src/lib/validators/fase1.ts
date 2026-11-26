import { z } from "zod";

export const loginSchema = z.object({
  username: z.string().trim().min(1, "Username wajib diisi."),
  password: z.string().min(1, "Kata sandi wajib diisi."),
});

export const PERAN_VALUES = [
  "SUPER_ADMIN",
  "TU_UMUM",
  "TU_KEUANGAN",
  "GURU_KELAS",
  "GURU_BIDANG",
  "TIM_KEAGAMAAN",
  "ORANG_TUA",
] as const;

export const createUserSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, "Username minimal 3 karakter.")
    .max(64, "Username maksimal 64 karakter.")
    .regex(/^[a-zA-Z0-9._-]+$/, "Username hanya boleh huruf, angka, titik, garis bawah, atau hubung."),
  nama: z.string().trim().min(2, "Nama lengkap wajib diisi.").max(120),
  kontak: z
    .string()
    .trim()
    .max(32, "Nomor kontak maksimal 32 karakter.")
    .optional()
    .or(z.literal("")),
  peran: z.enum(PERAN_VALUES, { message: "Peran tidak valid." }),
  password: z.string().min(8, "Kata sandi minimal 8 karakter.").max(100),
  waConsent: z.boolean().optional().default(false),
});

export const updateUserSchema = z.object({
  nama: z.string().trim().min(2, "Nama lengkap wajib diisi.").max(120).optional(),
  kontak: z.string().trim().max(32).optional().nullable(),
  peran: z.enum(PERAN_VALUES).optional(),
  statusAktif: z.boolean().optional(),
  waConsent: z.boolean().optional(),
});

export const resetPasswordSchema = z.object({
  password: z.string().min(8, "Kata sandi baru minimal 8 karakter.").max(100),
});

export const tahunAjaranSchema = z.object({
  nama: z.string().trim().min(4, "Nama tahun ajaran wajib diisi (mis. 2026/2027).").max(32),
  semester: z.enum(["GANJIL", "GENAP"], { message: "Semester harus GANJIL atau GENAP." }),
  isAktif: z.boolean().optional().default(false),
});

export const kelasSchema = z.object({
  nama: z.string().trim().min(1, "Nama kelas wajib diisi.").max(32),
  jenjang: z.string().trim().min(1, "Jenjang wajib diisi.").max(16),
  tahunAjaranId: z.string().min(1, "Tahun ajaran wajib dipilih."),
  waliKelasId: z.string().optional().nullable(),
});

export const siswaSchema = z.object({
  nis: z.string().trim().min(1, "NIS wajib diisi.").max(32),
  nisn: z.string().trim().min(1, "NISN wajib diisi.").max(32),
  nama: z.string().trim().min(2, "Nama siswa wajib diisi.").max(120),
  jenisKelamin: z.enum(["L", "P"], { message: "Jenis kelamin harus L atau P." }),
  tempatLahir: z.string().trim().min(2, "Tempat lahir wajib diisi.").max(80),
  tanggalLahir: z.string().refine((v) => !Number.isNaN(Date.parse(v)), {
    message: "Tanggal lahir tidak valid.",
  }),
  alamat: z.string().trim().min(3, "Alamat wajib diisi."),
  namaAyah: z.string().trim().min(2, "Nama ayah wajib diisi.").max(120),
  namaIbu: z.string().trim().min(2, "Nama ibu wajib diisi.").max(120),
  kelasId: z.string().optional().nullable(),
});

export const relasiWaliSchema = z.object({
  userId: z.string().min(1, "Akun orang tua wajib dipilih."),
  siswaId: z.string().min(1, "Siswa wajib dipilih."),
  hubungan: z.enum(["AYAH", "IBU", "WALI"], { message: "Hubungan wali tidak valid." }),
});

export const mapelSchema = z.object({
  kode: z
    .string()
    .trim()
    .min(2, "Kode mapel minimal 2 karakter.")
    .max(32)
    .regex(/^[A-Za-z0-9_-]+$/, "Kode mapel hanya boleh huruf, angka, _ atau -."),
  nama: z.string().trim().min(2, "Nama mata pelajaran wajib diisi.").max(120),
  jenjang: z.string().trim().min(1, "Jenjang wajib diisi.").max(16),
});

const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

export const jadwalSchema = z
  .object({
    mapelId: z.string().min(1, "Mata pelajaran wajib dipilih."),
    kelasId: z.string().min(1, "Kelas wajib dipilih."),
    tahunAjaranId: z.string().min(1, "Tahun ajaran wajib dipilih."),
    guruId: z.string().min(1, "Guru pengampu wajib dipilih."),
    hari: z.enum(["SENIN", "SELASA", "RABU", "KAMIS", "JUMAT", "SABTU"], {
      message: "Hari tidak valid.",
    }),
    jamMulai: z.string().regex(TIME_RE, "Format jam mulai harus HH:MM (mis. 07:30)."),
    jamSelesai: z.string().regex(TIME_RE, "Format jam selesai harus HH:MM (mis. 08:50)."),
  })
  .refine((d) => d.jamMulai < d.jamSelesai, {
    message: "Jam selesai harus lebih besar dari jam mulai.",
    path: ["jamSelesai"],
  });

export function isTimeOverlap(
  startA: string,
  endA: string,
  startB: string,
  endB: string
): boolean {
  return startA < endB && startB < endA;
}
