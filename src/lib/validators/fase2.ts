import { z } from "zod";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export const absensiBulkSchema = z.object({
  kelasId: z.string().min(1, "Kelas wajib dipilih."),
  tanggal: z.string().regex(DATE_RE, "Format tanggal harus YYYY-MM-DD."),
  items: z
    .array(
      z.object({
        siswaId: z.string().min(1, "Siswa wajib dipilih."),
        status: z.enum(["HADIR", "IZIN", "SAKIT"], {
          message: "Status absensi harus Hadir, Izin, atau Sakit.",
        }),
        catatan: z.string().max(300).optional().nullable(),
      })
    )
    .min(1, "Minimal satu siswa harus diisi status absensinya."),
});

export const absensiUpdateSchema = z.object({
  status: z.enum(["HADIR", "IZIN", "SAKIT"], {
    message: "Status absensi harus Hadir, Izin, atau Sakit.",
  }),
  catatan: z.string().max(300).optional().nullable(),
});

export const tabunganCreateSchema = z.object({
  siswaId: z.string().min(1, "Siswa wajib dipilih."),
  tanggal: z.string().regex(DATE_RE, "Format tanggal harus YYYY-MM-DD."),
  nominal: z.coerce
    .number({ message: "Nominal harus berupa angka." })
    .positive("Nominal tabungan harus bernilai positif.")
    .max(100000000, "Nominal terlalu besar."),
  catatan: z.string().max(300).optional().nullable(),
});

export const tabunganEditTuSchema = z.object({
  nominal: z.coerce
    .number({ message: "Nominal harus berupa angka." })
    .positive("Nominal tabungan harus bernilai positif.")
    .max(100000000, "Nominal terlalu besar.")
    .optional(),
  ceklisKesesuaian: z.boolean({
    message: "Ceklis kesesuaian harus berupa nilai boolean.",
  }),
  catatan: z.string().max(300).optional().nullable(),
});

export const tugasSchema = z.object({
  judul: z.string().trim().min(3, "Judul tugas minimal 3 karakter.").max(180),
  mapelId: z.string().min(1, "Mata pelajaran wajib dipilih."),
  kelasId: z.string().min(1, "Kelas wajib dipilih."),
  tenggat: z.string().refine((v) => !Number.isNaN(Date.parse(v)), {
    message: "Tanggal tenggat tugas tidak valid.",
  }),
  instruksi: z.string().trim().min(3, "Instruksi tugas wajib diisi."),
});

export const jurnalSchema = z.object({
  tanggal: z.string().regex(DATE_RE, "Format tanggal harus YYYY-MM-DD."),
  mapelId: z.string().min(1, "Mata pelajaran wajib dipilih."),
  kelasId: z.string().min(1, "Kelas wajib dipilih."),
  bab: z.string().trim().min(2, "Bab / materi wajib diisi.").max(160),
  kegiatan: z.string().trim().min(3, "Kegiatan mengajar wajib diisi."),
  kejadianLuarBiasa: z.string().max(1000).optional().nullable(),
});

export const BULAN_SPP = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
] as const;

export const TAHUN_PEMBAYARAN = ["2026", "2027", "2028", "2029", "2030"] as const;

const SPP_PERIODE_SET = new Set<string>(
  TAHUN_PEMBAYARAN.flatMap((t) => BULAN_SPP.map((b) => `${b} ${t}`))
);
const TAHUN_PEMBAYARAN_SET = new Set<string>(TAHUN_PEMBAYARAN);

export const pembayaranCreateSchema = z
  .object({
    siswaId: z.string().min(1, "Siswa wajib dipilih."),
    tahunAjaranId: z.string().min(1, "Tahun ajaran wajib dipilih."),
    jenis: z.enum(["SPP", "DAFTAR_ULANG"], {
      message: "Jenis pembayaran harus SPP atau DAFTAR_ULANG.",
    }),
    periode: z.string().trim().min(2, "Periode pembayaran wajib diisi.").max(64),
    nominal: z.coerce
      .number({ message: "Nominal tagihan harus berupa angka." })
      .positive("Nominal tagihan harus positif."),
    nominalTerbayar: z.coerce
      .number({ message: "Nominal terbayar harus berupa angka." })
      .min(0, "Nominal terbayar tidak boleh negatif."),
    status: z.enum(["BELUM", "SEBAGIAN", "LUNAS"], {
      message: "Status awal harus BELUM, SEBAGIAN, atau LUNAS.",
    }),
    catatan: z.string().max(300).optional().nullable(),
  })
  .superRefine((d, ctx) => {
    if (d.nominalTerbayar > d.nominal) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Nominal terbayar tidak boleh melebihi nominal tagihan.",
        path: ["nominalTerbayar"],
      });
    }
    if (d.jenis === "SPP" && !SPP_PERIODE_SET.has(d.periode)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message:
          "Periode SPP harus dipilih dari Bulan (Januari–Desember) dan Tahun (2026–2030).",
        path: ["periode"],
      });
    }
    if (d.jenis === "DAFTAR_ULANG" && !TAHUN_PEMBAYARAN_SET.has(d.periode)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Periode Daftar Ulang harus berupa tahun antara 2026 sampai 2030.",
        path: ["periode"],
      });
    }
  });

export const pembayaranUpdateSchema = z.object({
  nominalTerbayar: z.coerce
    .number({ message: "Nominal terbayar harus berupa angka." })
    .min(0, "Nominal terbayar tidak boleh negatif.")
    .optional(),
  status: z.enum(["BELUM", "SEBAGIAN", "LUNAS", "TERVALIDASI"]).optional(),
  catatan: z.string().max(300).optional().nullable(),
});
