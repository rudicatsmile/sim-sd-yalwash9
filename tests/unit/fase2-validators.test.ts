import { describe, expect, it } from "vitest";
import {
  absensiBulkSchema,
  pembayaranCreateSchema,
  tabunganCreateSchema,
} from "@/lib/validators/fase2";
import { validateUploadFile } from "@/lib/storage/storage";

describe("Fase 2 - Validator Operasional Kelas & Keuangan", () => {
  it("FR-GK-02: menolak absensi dengan status tidak valid", () => {
    const bad = absensiBulkSchema.safeParse({
      kelasId: "k1",
      tanggal: "2026-11-26",
      items: [{ siswaId: "s1", status: "ALPA" }],
    });
    expect(bad.success).toBe(false);
  });

  it("FR-GK-03: menolak nominal tabungan <= 0", () => {
    expect(
      tabunganCreateSchema.safeParse({
        siswaId: "s1",
        tanggal: "2026-11-26",
        nominal: 0,
      }).success
    ).toBe(false);

    expect(
      tabunganCreateSchema.safeParse({
        siswaId: "s1",
        tanggal: "2026-11-26",
        nominal: -5000,
      }).success
    ).toBe(false);
  });

  it("FR-TU-04: menolak nominal terbayar melebihi tagihan", () => {
    const bad = pembayaranCreateSchema.safeParse({
      siswaId: "s1",
      tahunAjaranId: "t1",
      jenis: "SPP",
      periode: "Agustus 2026",
      nominal: 300000,
      nominalTerbayar: 400000,
      status: "LUNAS",
    });
    expect(bad.success).toBe(false);
  });

  it("FR-GK-04: menolak berkas eksekusi/tidak diizinkan pada upload media tugas", () => {
    const exeFile = new File(["abc"], "malware.exe", {
      type: "application/x-msdownload",
    });
    expect(validateUploadFile(exeFile)).toContain("tidak diizinkan");

    const pdfFile = new File(["%PDF-1.4"], "lembar-kerja.pdf", {
      type: "application/pdf",
    });
    expect(validateUploadFile(pdfFile)).toBeNull();
  });
});
