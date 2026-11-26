import { z } from "zod";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const nilaiAngka = z.coerce
  .number({ message: "Nilai harus berupa angka." })
  .min(0, "Nilai minimal 0.")
  .max(100, "Nilai maksimal 100.");

export const formatifBulkSchema = z.object({
  kelasId: z.string().min(1, "Kelas wajib dipilih."),
  mapelId: z.string().min(1, "Mata pelajaran wajib dipilih."),
  tanggal: z.string().regex(DATE_RE, "Format tanggal harus YYYY-MM-DD."),
  bab: z.string().trim().min(1, "Bab wajib diisi.").max(160),
  subbab: z.string().trim().min(1, "Subbab wajib diisi.").max(160),
  items: z
    .array(
      z.object({
        siswaId: z.string().min(1),
        nilai: nilaiAngka,
      })
    )
    .min(1, "Minimal satu siswa harus diisi nilainya."),
});

export const sumatifHarianBulkSchema = z.object({
  kelasId: z.string().min(1, "Kelas wajib dipilih."),
  mapelId: z.string().min(1, "Mata pelajaran wajib dipilih."),
  tanggal: z.string().regex(DATE_RE, "Format tanggal harus YYYY-MM-DD."),
  bab: z.string().trim().min(1, "Bab wajib diisi.").max(160),
  items: z
    .array(
      z.object({
        siswaId: z.string().min(1),
        nilai: nilaiAngka,
      })
    )
    .min(1, "Minimal satu siswa harus diisi nilainya."),
});

export const stsSasBulkSchema = z.object({
  kelasId: z.string().min(1, "Kelas wajib dipilih."),
  mapelId: z.string().min(1, "Mata pelajaran wajib dipilih."),
  jenis: z.enum(["STS", "SAS"], { message: "Jenis harus STS atau SAS." }),
  items: z
    .array(
      z.object({
        siswaId: z.string().min(1),
        nilai: nilaiAngka,
      })
    )
    .min(1, "Minimal satu siswa harus diisi nilainya."),
});

export const bobotConfigSchema = z
  .object({
    tahunAjaranId: z.string().min(1, "Tahun ajaran wajib dipilih."),
    jenjang: z.string().trim().max(16).optional().nullable(),
    mapelId: z.string().optional().nullable(),
    bobotFormatif: z.coerce.number().int().min(0).max(100),
    bobotSumatifHarian: z.coerce.number().int().min(0).max(100),
    bobotSTS: z.coerce.number().int().min(0).max(100),
    bobotSAS: z.coerce.number().int().min(0).max(100),
    modeKomponenKosong: z.enum(["ABAIKAN_DAN_RENORMALISASI", "HITUNG_NOL"]),
  })
  .refine(
    (d) =>
      d.bobotFormatif + d.bobotSumatifHarian + d.bobotSTS + d.bobotSAS === 100,
    {
      message: "Total bobot seluruh komponen (Formatif + Sumatif Harian + STS + SAS) harus tepat 100%.",
      path: ["bobotSAS"],
    }
  );
