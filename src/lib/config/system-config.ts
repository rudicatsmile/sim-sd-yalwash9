import { cache } from "react";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";

export type ThemePresetKey = "emerald" | "blue" | "teal" | "indigo" | "amber";

export interface ThemePresetStyle {
  key: ThemePresetKey;
  label: string;
  swatchHex: string;
  sidebarActiveClass: string;
  loginBgClass: string;
  accentBadgeClass: string;
  accentTextClass: string;
  primaryBgClass: string;
}

export const THEME_PRESETS: Record<ThemePresetKey, ThemePresetStyle> = {
  emerald: {
    key: "emerald",
    label: "Hijau Zamrud (Default Sekolah)",
    swatchHex: "#047857",
    sidebarActiveClass: "bg-emerald-50 text-emerald-800 border border-emerald-200",
    loginBgClass: "bg-gradient-to-br from-emerald-50 via-slate-50 to-slate-100",
    accentBadgeClass: "bg-emerald-100 text-emerald-800 border-emerald-200",
    accentTextClass: "text-emerald-700",
    primaryBgClass: "bg-emerald-700 hover:bg-emerald-800",
  },
  blue: {
    key: "blue",
    label: "Biru Akademik",
    swatchHex: "#1d4ed8",
    sidebarActiveClass: "bg-blue-50 text-blue-800 border border-blue-200",
    loginBgClass: "bg-gradient-to-br from-blue-50 via-slate-50 to-slate-100",
    accentBadgeClass: "bg-blue-100 text-blue-800 border-blue-200",
    accentTextClass: "text-blue-700",
    primaryBgClass: "bg-blue-700 hover:bg-blue-800",
  },
  teal: {
    key: "teal",
    label: "Teal Modern",
    swatchHex: "#0f766e",
    sidebarActiveClass: "bg-teal-50 text-teal-800 border border-teal-200",
    loginBgClass: "bg-gradient-to-br from-teal-50 via-slate-50 to-slate-100",
    accentBadgeClass: "bg-teal-100 text-teal-800 border-teal-200",
    accentTextClass: "text-teal-700",
    primaryBgClass: "bg-teal-700 hover:bg-teal-800",
  },
  indigo: {
    key: "indigo",
    label: "Indigo Elegan",
    swatchHex: "#4338ca",
    sidebarActiveClass: "bg-indigo-50 text-indigo-800 border border-indigo-200",
    loginBgClass: "bg-gradient-to-br from-indigo-50 via-slate-50 to-slate-100",
    accentBadgeClass: "bg-indigo-100 text-indigo-800 border-indigo-200",
    accentTextClass: "text-indigo-700",
    primaryBgClass: "bg-indigo-700 hover:bg-indigo-800",
  },
  amber: {
    key: "amber",
    label: "Emas Al Wathoniyah",
    swatchHex: "#b45309",
    sidebarActiveClass: "bg-amber-50 text-amber-900 border border-amber-300",
    loginBgClass: "bg-gradient-to-br from-amber-50 via-slate-50 to-slate-100",
    accentBadgeClass: "bg-amber-100 text-amber-900 border-amber-300",
    accentTextClass: "text-amber-700",
    primaryBgClass: "bg-amber-700 hover:bg-amber-800",
  },
};

export function getThemePreset(key?: string | null): ThemePresetStyle {
  if (key && key in THEME_PRESETS) {
    return THEME_PRESETS[key as ThemePresetKey];
  }
  return THEME_PRESETS.emerald;
}

export interface PublicSystemConfig {
  id: string | null;
  namaAplikasi: string;
  namaSekolah: string;
  subjudul: string;
  npsn: string;
  alamat: string;
  telepon: string;
  email: string;
  website: string;
  teksFooter: string;
  waPrefix: string;
  warnaTema: ThemePresetKey;
  maintenanceMode: boolean;
  maintenanceMessage: string;
  logoUrl: string;
  faviconUrl: string;
  hasCustomLogo: boolean;
  hasCustomFavicon: boolean;
  updatedAt: string | null;
}

export const DEFAULT_LOGO_PATH = "/images/logo-default.png";

export const DEFAULT_PUBLIC_SYSTEM_CONFIG: PublicSystemConfig = {
  id: null,
  namaAplikasi: "Sistem Informasi Sekolah",
  namaSekolah: "SD Al Wathoniyah 9",
  subjudul: "Jakarta Timur",
  npsn: "",
  alamat: "",
  telepon: "",
  email: "",
  website: "",
  teksFooter: "© 2026 SD Al Wathoniyah 9. Sistem Informasi Sekolah.",
  waPrefix: "SD Al Wathoniyah 9",
  warnaTema: "emerald",
  maintenanceMode: false,
  maintenanceMessage:
    "Sistem sedang dalam pemeliharaan terjadwal. Silakan coba beberapa saat lagi.",
  logoUrl: DEFAULT_LOGO_PATH,
  faviconUrl: DEFAULT_LOGO_PATH,
  hasCustomLogo: false,
  hasCustomFavicon: false,
  updatedAt: null,
};

export const systemConfigFormSchema = z.object({
  namaAplikasi: z
    .string()
    .trim()
    .min(2, "Nama aplikasi minimal 2 karakter.")
    .max(120, "Nama aplikasi maksimal 120 karakter."),
  namaSekolah: z
    .string()
    .trim()
    .min(2, "Nama sekolah minimal 2 karakter.")
    .max(120, "Nama sekolah maksimal 120 karakter."),
  subjudul: z.string().trim().max(160, "Subjudul maksimal 160 karakter.").default(""),
  npsn: z.string().trim().max(32, "NPSN maksimal 32 karakter.").optional().nullable(),
  alamat: z.string().trim().max(500, "Alamat maksimal 500 karakter.").optional().nullable(),
  telepon: z.string().trim().max(40, "Telepon maksimal 40 karakter.").optional().nullable(),
  email: z
    .string()
    .trim()
    .max(120)
    .refine((v) => !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), "Format email tidak valid.")
    .optional()
    .nullable(),
  website: z
    .string()
    .trim()
    .max(160)
    .refine(
      (v) => !v || /^https?:\/\/.+/i.test(v),
      "URL website harus diawali http:// atau https://"
    )
    .optional()
    .nullable(),
  teksFooter: z
    .string()
    .trim()
    .min(2, "Teks footer wajib diisi.")
    .max(200, "Teks footer maksimal 200 karakter."),
  waPrefix: z
    .string()
    .trim()
    .min(2, "Prefix WhatsApp wajib diisi.")
    .max(64, "Prefix WhatsApp maksimal 64 karakter."),
  warnaTema: z.enum(["emerald", "blue", "teal", "indigo", "amber"]).default("emerald"),
  maintenanceMode: z.boolean().default(false),
  maintenanceMessage: z
    .string()
    .trim()
    .min(5, "Pesan mode pemeliharaan minimal 5 karakter.")
    .max(500, "Pesan mode pemeliharaan maksimal 500 karakter."),
});

const MAX_LOGO_BYTES = 2 * 1024 * 1024; // 2 MB
const MAX_FAVICON_BYTES = 1 * 1024 * 1024; // 1 MB

function detectImageMimeFromBytes(buf: Buffer): string | null {
  if (buf.length >= 8 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
    return "image/png";
  }
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return "image/jpeg";
  }
  if (
    buf.length >= 12 &&
    buf.toString("ascii", 0, 4) === "RIFF" &&
    buf.toString("ascii", 8, 12) === "WEBP"
  ) {
    return "image/webp";
  }
  if (buf.length >= 4 && buf[0] === 0x00 && buf[1] === 0x00 && buf[2] === 0x01 && buf[3] === 0x00) {
    return "image/x-icon";
  }
  return null;
}

export async function validateBrandingImage(
  file: File,
  kind: "logo" | "favicon"
): Promise<{ base64: string; mime: string }> {
  const maxBytes = kind === "logo" ? MAX_LOGO_BYTES : MAX_FAVICON_BYTES;
  const maxLabel = kind === "logo" ? "2 MB" : "1 MB";

  if (file.size <= 0) {
    throw new Error(`Berkas ${kind} tidak boleh kosong.`);
  }
  if (file.size > maxBytes) {
    throw new Error(`Ukuran berkas ${kind} maksimal ${maxLabel}.`);
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const detectedMime = detectImageMimeFromBytes(buffer);

  const allowedLogo = new Set(["image/png", "image/jpeg", "image/webp"]);
  const allowedFavicon = new Set(["image/png", "image/jpeg", "image/webp", "image/x-icon"]);
  const allowed = kind === "logo" ? allowedLogo : allowedFavicon;

  if (!detectedMime || !allowed.has(detectedMime)) {
    throw new Error(
      kind === "logo"
        ? "Format logo harus berupa gambar PNG, JPG, atau WebP yang valid."
        : "Format favicon harus berupa PNG, ICO, JPG, atau WebP yang valid."
    );
  }

  return {
    base64: buffer.toString("base64"),
    mime: detectedMime,
  };
}

let tableEnsured = false;

export async function ensureSystemConfigTable(): Promise<void> {
  if (tableEnsured) return;
  try {
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS \`SystemConfig\` (
        \`id\` VARCHAR(191) NOT NULL,
        \`namaAplikasi\` VARCHAR(120) NOT NULL DEFAULT 'Sistem Informasi Sekolah',
        \`namaSekolah\` VARCHAR(120) NOT NULL DEFAULT 'SD Al Wathoniyah 9',
        \`subjudul\` VARCHAR(160) NOT NULL DEFAULT 'Jakarta Timur',
        \`npsn\` VARCHAR(32) NULL,
        \`alamat\` TEXT NULL,
        \`telepon\` VARCHAR(40) NULL,
        \`email\` VARCHAR(120) NULL,
        \`website\` VARCHAR(160) NULL,
        \`teksFooter\` VARCHAR(200) NOT NULL DEFAULT '© 2026 SD Al Wathoniyah 9. Sistem Informasi Sekolah.',
        \`waPrefix\` VARCHAR(64) NOT NULL DEFAULT 'SD Al Wathoniyah 9',
        \`warnaTema\` VARCHAR(24) NOT NULL DEFAULT 'emerald',
        \`maintenanceMode\` BOOLEAN NOT NULL DEFAULT false,
        \`maintenanceMessage\` TEXT NOT NULL,
        \`logoData\` LONGTEXT NULL,
        \`logoMime\` VARCHAR(64) NULL,
        \`logoUpdatedAt\` DATETIME(3) NULL,
        \`faviconData\` LONGTEXT NULL,
        \`faviconMime\` VARCHAR(64) NULL,
        \`faviconUpdatedAt\` DATETIME(3) NULL,
        \`updatedById\` VARCHAR(191) NULL,
        \`updatedAt\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
        PRIMARY KEY (\`id\`)
      ) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
    `);
    tableEnsured = true;
  } catch (err) {
    console.warn("[CONFIG] Gagal auto-create SystemConfig table:", err);
  }
}

export function mapRecordToPublicConfig(row: {
  id: string;
  namaAplikasi: string;
  namaSekolah: string;
  subjudul: string;
  npsn: string | null;
  alamat: string | null;
  telepon: string | null;
  email: string | null;
  website: string | null;
  teksFooter: string;
  waPrefix: string;
  warnaTema: string;
  maintenanceMode: boolean;
  maintenanceMessage: string;
  logoMime: string | null;
  logoUpdatedAt: Date | null;
  faviconMime: string | null;
  faviconUpdatedAt: Date | null;
  updatedAt: Date;
} | null): PublicSystemConfig {
  if (!row) return DEFAULT_PUBLIC_SYSTEM_CONFIG;

  const hasCustomLogo = Boolean(row.logoMime);
  const hasCustomFavicon = Boolean(row.faviconMime);
  const logoVer = row.logoUpdatedAt?.getTime() ?? row.updatedAt.getTime();
  const faviconVer =
    row.faviconUpdatedAt?.getTime() ?? row.logoUpdatedAt?.getTime() ?? row.updatedAt.getTime();

  const logoUrl = hasCustomLogo ? `/api/branding/logo?v=${logoVer}` : DEFAULT_LOGO_PATH;
  const faviconUrl = hasCustomFavicon
    ? `/api/branding/favicon?v=${faviconVer}`
    : hasCustomLogo
      ? `/api/branding/favicon?v=${logoVer}`
      : DEFAULT_LOGO_PATH;

  return {
    id: row.id,
    namaAplikasi: row.namaAplikasi,
    namaSekolah: row.namaSekolah,
    subjudul: row.subjudul,
    npsn: row.npsn ?? "",
    alamat: row.alamat ?? "",
    telepon: row.telepon ?? "",
    email: row.email ?? "",
    website: row.website ?? "",
    teksFooter: row.teksFooter,
    waPrefix: row.waPrefix,
    warnaTema: getThemePreset(row.warnaTema).key,
    maintenanceMode: row.maintenanceMode,
    maintenanceMessage: row.maintenanceMessage,
    logoUrl,
    faviconUrl,
    hasCustomLogo,
    hasCustomFavicon,
    updatedAt: row.updatedAt.toISOString(),
  };
}

export const getPublicSystemConfig = cache(async (): Promise<PublicSystemConfig> => {
  try {
    const row = await prisma.systemConfig.findFirst({
      select: {
        id: true,
        namaAplikasi: true,
        namaSekolah: true,
        subjudul: true,
        npsn: true,
        alamat: true,
        telepon: true,
        email: true,
        website: true,
        teksFooter: true,
        waPrefix: true,
        warnaTema: true,
        maintenanceMode: true,
        maintenanceMessage: true,
        logoMime: true,
        logoUpdatedAt: true,
        faviconMime: true,
        faviconUpdatedAt: true,
        updatedAt: true,
      },
    });
    return mapRecordToPublicConfig(row);
  } catch {
    return DEFAULT_PUBLIC_SYSTEM_CONFIG;
  }
});

export async function getFreshPublicSystemConfig(): Promise<PublicSystemConfig> {
  try {
    const row = await prisma.systemConfig.findFirst({
      select: {
        id: true,
        namaAplikasi: true,
        namaSekolah: true,
        subjudul: true,
        npsn: true,
        alamat: true,
        telepon: true,
        email: true,
        website: true,
        teksFooter: true,
        waPrefix: true,
        warnaTema: true,
        maintenanceMode: true,
        maintenanceMessage: true,
        logoMime: true,
        logoUpdatedAt: true,
        faviconMime: true,
        faviconUpdatedAt: true,
        updatedAt: true,
      },
    });
    return mapRecordToPublicConfig(row);
  } catch {
    return DEFAULT_PUBLIC_SYSTEM_CONFIG;
  }
}

export function sanitizeSystemConfigForAudit(
  row: {
    id: string;
    namaAplikasi: string;
    namaSekolah: string;
    subjudul: string;
    npsn: string | null;
    alamat: string | null;
    telepon: string | null;
    email: string | null;
    website: string | null;
    teksFooter: string;
    waPrefix: string;
    warnaTema: string;
    maintenanceMode: boolean;
    maintenanceMessage: string;
    logoMime: string | null;
    faviconMime: string | null;
  } | null
) {
  if (!row) return undefined;
  return {
    id: row.id,
    namaAplikasi: row.namaAplikasi,
    namaSekolah: row.namaSekolah,
    subjudul: row.subjudul,
    npsn: row.npsn,
    alamat: row.alamat,
    telepon: row.telepon,
    email: row.email,
    website: row.website,
    teksFooter: row.teksFooter,
    waPrefix: row.waPrefix,
    warnaTema: row.warnaTema,
    maintenanceMode: row.maintenanceMode,
    maintenanceMessage: row.maintenanceMessage,
    hasCustomLogo: Boolean(row.logoMime),
    logoMime: row.logoMime,
    hasCustomFavicon: Boolean(row.faviconMime),
    faviconMime: row.faviconMime,
  };
}
