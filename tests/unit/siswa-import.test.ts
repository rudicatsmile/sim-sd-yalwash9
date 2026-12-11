import { describe, expect, it } from "vitest";
import {
  DEFAULT_IMPORT_ALAMAT,
  DEFAULT_IMPORT_TANGGAL_LAHIR,
  DEFAULT_IMPORT_TEMPAT_LAHIR,
  SISWA_IMPORT_COLUMNS,
  normalizeImportHeader,
  normalizeJenisKelamin,
  normalizeTanggalLahir,
  siswaImportRowSchema,
} from "@/lib/validators/siswa-import";

describe("siswa-import helpers", () => {
  it("menormalkan header tabel ramah guru dan header teknis", () => {
    expect(normalizeImportHeader("NIS *")).toBe("nis");
    expect(normalizeImportHeader("Nama Siswa")).toBe("nama_siswa");
    expect(normalizeImportHeader("L/P")).toBe("l_p");
    expect(normalizeImportHeader("Tanggal Lahir")).toBe("tanggal_lahir");
    expect(normalizeImportHeader("Nama Ayah")).toBe("nama_ayah");
  });

  it("menormalkan variasi input jenis kelamin L/P", () => {
    expect(normalizeJenisKelamin("L")).toBe("L");
    expect(normalizeJenisKelamin("Laki-laki")).toBe("L");
    expect(normalizeJenisKelamin("Pria")).toBe("L");
    expect(normalizeJenisKelamin("p")).toBe("P");
    expect(normalizeJenisKelamin("Perempuan")).toBe("P");
    expect(normalizeJenisKelamin("Wanita")).toBe("P");
    expect(normalizeJenisKelamin("lainnya")).toBeNull();
  });

  it("menormalkan berbagai format tanggal lahir serta menolak tanggal tidak valid", () => {
    expect(normalizeTanggalLahir("")).toBe(DEFAULT_IMPORT_TANGGAL_LAHIR);
    expect(normalizeTanggalLahir("2015-05-12")).toBe("2015-05-12");
    expect(normalizeTanggalLahir("12/05/2015")).toBe("2015-05-12");
    expect(normalizeTanggalLahir("12-05-2015")).toBe("2015-05-12");
    expect(normalizeTanggalLahir("31/02/2015")).toBeNull();
  });

  it("memvalidasi baris impor sesuai isi tabel dengan nilai bawaan untuk kolom opsional", () => {
    const minimal = siswaImportRowSchema.safeParse({
      nis: "2026101",
      nisn: "0091234567",
      nama: "Siti Rahma",
      jenisKelamin: "P",
      tempatLahir: "",
      tanggalLahir: DEFAULT_IMPORT_TANGGAL_LAHIR,
      alamat: "",
      namaAyah: "Hasan",
      namaIbu: "Aminah",
      kelasId: null,
    });
    expect(minimal.success).toBe(true);
    if (minimal.success) {
      expect(minimal.data.tempatLahir).toBe(DEFAULT_IMPORT_TEMPAT_LAHIR);
      expect(minimal.data.alamat).toBe(DEFAULT_IMPORT_ALAMAT);
    }

    expect(SISWA_IMPORT_COLUMNS.slice(0, 7).map((c) => c.header)).toEqual([
      "NIS",
      "NISN",
      "Nama Siswa",
      "L/P",
      "Kelas",
      "Nama Ayah",
      "Nama Ibu",
    ]);
  });
});
