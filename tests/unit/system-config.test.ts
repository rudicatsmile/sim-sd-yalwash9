import { describe, expect, it } from "vitest";
import {
  DEFAULT_LOGO_PATH,
  DEFAULT_PUBLIC_SYSTEM_CONFIG,
  getThemePreset,
  mapRecordToPublicConfig,
  sanitizeSystemConfigForAudit,
  systemConfigFormSchema,
  validateBrandingImage,
} from "@/lib/config/system-config";

describe("Konfigurasi Sistem & Branding", () => {
  it("validasi schema form menerima konfigurasi lengkap dan menolak input tidak valid", () => {
    const valid = systemConfigFormSchema.safeParse({
      namaAplikasi: "Portal Akademik",
      namaSekolah: "SD Al Wathoniyah 9",
      subjudul: "Jakarta Timur",
      npsn: "20101234",
      alamat: "Jl. Raya Bekasi KM 17",
      telepon: "(021) 4601234",
      email: "admin@yalwash9.org",
      website: "https://portal-sd.yalwash9.org",
      teksFooter: "© 2026 SD Al Wathoniyah 9",
      waPrefix: "SD Al Wathoniyah 9",
      warnaTema: "amber",
      maintenanceMode: true,
      maintenanceMessage: "Sedang pemeliharaan sistem terjadwal.",
    });
    expect(valid.success).toBe(true);

    const badEmail = systemConfigFormSchema.safeParse({
      ...valid.data,
      email: "bukan-email",
    });
    expect(badEmail.success).toBe(false);

    const badWebsite = systemConfigFormSchema.safeParse({
      ...valid.data,
      website: "ftp://portal-sd.yalwash9.org",
    });
    expect(badWebsite.success).toBe(false);
  });

  it("validasi magic bytes image logo & favicon menolak SVG/berkas palsu", async () => {
    const pngBytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);
    const validPng = new File([pngBytes], "logo.png", { type: "image/png" });
    const parsedLogo = await validateBrandingImage(validPng, "logo");
    expect(parsedLogo.mime).toBe("image/png");
    expect(parsedLogo.base64.length).toBeGreaterThan(0);

    const icoBytes = new Uint8Array([0x00, 0x00, 0x01, 0x00, 0x01, 0x00]);
    const validIco = new File([icoBytes], "favicon.ico", { type: "image/x-icon" });
    const parsedFav = await validateBrandingImage(validIco, "favicon");
    expect(parsedFav.mime).toBe("image/x-icon");

    const svgFake = new File(["<svg><script>alert(1)</script></svg>"], "evil.svg", {
      type: "image/svg+xml",
    });
    await expect(validateBrandingImage(svgFake, "logo")).rejects.toThrow(/Format logo harus/);
  });

  it("mapping record menangani fallback logo & favicon dan sanitasi AuditLog tidak menyertakan blob base64", () => {
    expect(mapRecordToPublicConfig(null)).toEqual(DEFAULT_PUBLIC_SYSTEM_CONFIG);

    const now = new Date("2026-11-27T07:00:00.000Z");
    const mapped = mapRecordToPublicConfig({
      id: "cfg1",
      namaAplikasi: "Portal Sekolah",
      namaSekolah: "SD Al Wathoniyah 9",
      subjudul: "Jakarta Timur",
      npsn: "123",
      alamat: null,
      telepon: null,
      email: null,
      website: null,
      teksFooter: "© 2026 SD Al Wathoniyah 9",
      waPrefix: "SD Al Wathoniyah 9",
      warnaTema: "unknown-key",
      maintenanceMode: false,
      maintenanceMessage: "Pemeliharaan",
      logoMime: "image/png",
      logoUpdatedAt: now,
      faviconMime: null,
      faviconUpdatedAt: null,
      updatedAt: now,
    });

    expect(mapped.warnaTema).toBe("emerald");
    expect(mapped.logoUrl).toBe(`/api/branding/logo?v=${now.getTime()}`);
    expect(mapped.faviconUrl).toBe(`/api/branding/favicon?v=${now.getTime()}`);
    expect(mapped.hasCustomLogo).toBe(true);
    expect(mapped.hasCustomFavicon).toBe(false);

    const audited = sanitizeSystemConfigForAudit({
      ...mapped,
      id: "cfg1",
      logoMime: "image/png",
      faviconMime: null,
    });
    expect(audited).toBeDefined();
    expect("logoData" in (audited as Record<string, unknown>)).toBe(false);
    expect(audited?.hasCustomLogo).toBe(true);
    expect(getThemePreset("amber").key).toBe("amber");
    expect(DEFAULT_PUBLIC_SYSTEM_CONFIG.logoUrl).toBe(DEFAULT_LOGO_PATH);
  });
});
