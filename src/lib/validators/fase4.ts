import { z } from "zod";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const scoreField = z.coerce
  .number({ message: "Nilai harus berupa angka." })
  .min(0, "Nilai minimal 0.")
  .max(100, "Nilai maksimal 100.");

export const setoranSalihaSchema = z
  .object({
    siswaId: z.string().min(1, "Santri/siswa wajib dipilih."),
    tanggal: z.string().regex(DATE_RE, "Format tanggal harus YYYY-MM-DD."),
    juz: z.coerce.number().int().min(1, "Juz minimal 1.").max(30, "Juz maksimal 30."),
    suratId: z.string().min(1, "Surat wajib dipilih."),
    ayatMulai: z.coerce.number().int().min(1, "Ayat mulai minimal 1."),
    ayatBerhenti: z.coerce.number().int().min(1, "Ayat berhenti minimal 1."),
    musyrifNama: z.string().trim().min(2, "Nama musyrif wajib diisi.").max(120),
    catatan: z.string().max(500).optional().nullable(),
  })
  .refine((d) => d.ayatBerhenti >= d.ayatMulai, {
    message: "Ayat berhenti tidak boleh kurang dari ayat mulai.",
    path: ["ayatBerhenti"],
  });

export const ujianSalihaSchema = z.object({
  siswaId: z.string().min(1, "Santri/siswa wajib dipilih."),
  tanggal: z.string().regex(DATE_RE, "Format tanggal harus YYYY-MM-DD."),
  juz: z.coerce.number().int().min(1).max(30),
  pengujiNama: z.string().trim().min(2, "Nama penguji wajib diisi.").max(120),
  tajwid: scoreField,
  tahfiz: scoreField,
  fashohah: scoreField,
  kelancaran: scoreField,
});

export const pembelajaranTakhossusSchema = z.object({
  siswaId: z.string().min(1, "Santri/siswa wajib dipilih."),
  tanggal: z.string().regex(DATE_RE, "Format tanggal harus YYYY-MM-DD."),
  formatifHarian: scoreField,
  sumatifHarian: scoreField,
  progresBacaan: scoreField,
});

export const ujianTakhossusSchema = z.object({
  siswaId: z.string().min(1, "Santri/siswa wajib dipilih."),
  tanggal: z.string().regex(DATE_RE, "Format tanggal harus YYYY-MM-DD."),
  hafalanSurat: scoreField,
  hafalanDoa: scoreField,
  materiTakhossus: scoreField,
});

export const kriteriaSalihaConfigSchema = z
  .object({
    program: z.literal("SALIHA"),
    bobotTajwid: z.coerce.number().int().min(0).max(100),
    bobotTahfiz: z.coerce.number().int().min(0).max(100),
    bobotFashohah: z.coerce.number().int().min(0).max(100),
    bobotKelancaran: z.coerce.number().int().min(0).max(100),
    nilaiMinimumLulus: scoreField,
    batasMinimumPerKomponen: scoreField.nullable().optional(),
  })
  .refine(
    (d) =>
      d.bobotTajwid + d.bobotTahfiz + d.bobotFashohah + d.bobotKelancaran === 100,
    {
      message: "Total bobot Saliha harus tepat 100%.",
      path: ["bobotKelancaran"],
    }
  );

export const kriteriaTakhossusConfigSchema = z
  .object({
    program: z.literal("TAKHOSSUS"),
    bobotHafalanSurat: z.coerce.number().int().min(0).max(100),
    bobotHafalanDoa: z.coerce.number().int().min(0).max(100),
    bobotMateriTakhossus: z.coerce.number().int().min(0).max(100),
    nilaiMinimumLulus: scoreField,
    batasMinimumPerKomponen: scoreField.nullable().optional(),
  })
  .refine(
    (d) =>
      d.bobotHafalanSurat + d.bobotHafalanDoa + d.bobotMateriTakhossus === 100,
    {
      message: "Total bobot Takhossus harus tepat 100%.",
      path: ["bobotMateriTakhossus"],
    }
  );
