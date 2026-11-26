import { describe, expect, it } from "vitest";
import {
  isTimeOverlap,
  jadwalSchema,
  loginSchema,
  siswaSchema,
} from "@/lib/validators/fase1";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { signSessionToken, verifySessionToken } from "@/lib/auth/session";

describe("Fase 1 - Validator & Keamanan Dasar", () => {
  it("FR-AUTH-01: menolak kredensial kosong dengan pesan bahasa Indonesia", () => {
    const res = loginSchema.safeParse({ username: "", password: "" });
    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.error.issues[0]?.message).toContain("wajib diisi");
    }
  });

  it("FR-AUTH-01: hash password dan verifikasi sesi token HMAC berfungsi valid", async () => {
    const hash = await hashPassword("Rahasia123!");
    expect(hash).not.toBe("Rahasia123!");
    expect(await verifyPassword("Rahasia123!", hash)).toBe(true);
    expect(await verifyPassword("Salah123!", hash)).toBe(false);

    const token = await signSessionToken({
      userId: "u1",
      peran: "TU_UMUM",
      nama: "Admin TU",
    });
    const verified = await verifySessionToken(token);
    expect(verified?.userId).toBe("u1");
    expect(verified?.peran).toBe("TU_UMUM");

    const tampered = token.slice(0, -3) + "xyz";
    expect(await verifySessionToken(tampered)).toBeNull();
  });

  it("FR-TU-01: memvalidasi kelengkapan field wajib siswa", () => {
    const invalid = siswaSchema.safeParse({
      nis: "",
      nisn: "0091",
      nama: "A",
      jenisKelamin: "X",
      tempatLahir: "",
      tanggalLahir: "invalid-date",
      alamat: "a",
      namaAyah: "",
      namaIbu: "",
    });
    expect(invalid.success).toBe(false);

    const valid = siswaSchema.safeParse({
      nis: "2026999",
      nisn: "0099999999",
      nama: "Zaid Bin Tsabit",
      jenisKelamin: "L",
      tempatLahir: "Bandung",
      tanggalLahir: "2013-01-10",
      alamat: "Jl. Pesantren No. 1",
      namaAyah: "Tsabit",
      namaIbu: "Aisyah",
    });
    expect(valid.success).toBe(true);
  });

  it("FR-TU-02: mendeteksi bentrok jadwal dan menolak jam selesai <= jam mulai", () => {
    expect(isTimeOverlap("07:30", "08:50", "08:00", "09:00")).toBe(true);
    expect(isTimeOverlap("07:30", "08:50", "08:50", "10:10")).toBe(false);

    const badOrder = jadwalSchema.safeParse({
      mapelId: "m1",
      kelasId: "k1",
      tahunAjaranId: "t1",
      guruId: "g1",
      hari: "SENIN",
      jamMulai: "09:00",
      jamSelesai: "08:00",
    });
    expect(badOrder.success).toBe(false);
  });
});
