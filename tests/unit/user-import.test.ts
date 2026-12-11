import { describe, expect, it } from "vitest";
import {
  DEFAULT_IMPORT_USER_PASSWORD,
  DEFAULT_IMPORT_USER_ROLE,
  USER_IMPORT_COLUMNS,
  normalizeHubunganWali,
  normalizeUserPeran,
  normalizeWaConsent,
  parseNisList,
  userImportRowSchema,
} from "@/lib/validators/user-import";

describe("user-import helpers", () => {
  it("menetapkan ORANG_TUA sebagai role default dan menormalkan variasi peran", () => {
    expect(normalizeUserPeran("")).toBe(DEFAULT_IMPORT_USER_ROLE);
    expect(normalizeUserPeran("ortu")).toBe("ORANG_TUA");
    expect(normalizeUserPeran("guru kelas")).toBe("GURU_KELAS");
    expect(normalizeUserPeran("TU_KEUANGAN")).toBe("TU_KEUANGAN");
    expect(normalizeUserPeran("PERAN_TIDAK_ADA")).toBeNull();
  });

  it("menormalkan persetujuan WA, hubungan wali, dan daftar NIS", () => {
    expect(normalizeWaConsent("Ya")).toBe(true);
    expect(normalizeWaConsent("TRUE")).toBe(true);
    expect(normalizeWaConsent("Tidak")).toBe(false);
    expect(normalizeWaConsent("")).toBe(false);

    expect(normalizeHubunganWali("")).toBe("WALI");
    expect(normalizeHubunganWali("ayah")).toBe("AYAH");
    expect(normalizeHubunganWali("IBU")).toBe("IBU");
    expect(normalizeHubunganWali("SEPUPU")).toBeNull();

    expect(parseNisList("2026001, 2026002; 2026001")).toEqual(["2026001", "2026002"]);
    expect(parseNisList("  ")).toEqual([]);
  });

  it("memvalidasi baris impor akun dengan default ORANG_TUA dan Password123!", () => {
    const parsed = userImportRowSchema.safeParse({
      username: "wali.budi",
      nama: "Bapak Budi",
      kontak: "081234567890",
      peran: normalizeUserPeran("")!,
      password: DEFAULT_IMPORT_USER_PASSWORD,
      waConsent: normalizeWaConsent(""),
    });

    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.peran).toBe("ORANG_TUA");
      expect(parsed.data.waConsent).toBe(false);
    }

    expect(USER_IMPORT_COLUMNS.map((c) => c.header)).toEqual([
      "Username",
      "Nama Lengkap",
      "No. WhatsApp",
      "Peran",
      "Kata Sandi",
      "Persetujuan WA",
      "NIS Siswa",
      "Hubungan",
    ]);
  });
});
