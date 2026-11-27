import { revalidatePath } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireApiAuth } from "@/lib/rbac/guard";
import { writeAuditLog } from "@/lib/audit/audit";
import {
  ensureSystemConfigTable,
  getFreshPublicSystemConfig,
  mapRecordToPublicConfig,
  sanitizeSystemConfigForAudit,
  systemConfigFormSchema,
  validateBrandingImage,
} from "@/lib/config/system-config";

function asTrimmedOrNull(val: FormDataEntryValue | null): string | null {
  if (typeof val !== "string") return null;
  const trimmed = val.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export async function GET(req: NextRequest) {
  const auth = await requireApiAuth(req, ["SUPER_ADMIN"]);
  if ("error" in auth) return auth.error;

  await ensureSystemConfigTable();
  const data = await getFreshPublicSystemConfig();
  return NextResponse.json({ data });
}

export async function PUT(req: NextRequest) {
  const auth = await requireApiAuth(req, ["SUPER_ADMIN"]);
  if ("error" in auth) return auth.error;

  await ensureSystemConfigTable();

  const contentType = req.headers.get("content-type") || "";
  let rawFields: Record<string, unknown> = {};
  let logoFile: File | null = null;
  let faviconFile: File | null = null;
  let resetLogo = false;
  let resetFavicon = false;

  if (contentType.includes("multipart/form-data")) {
    const form = await req.formData().catch(() => null);
    if (!form) {
      return NextResponse.json({ error: "Data formulir tidak valid." }, { status: 400 });
    }

    rawFields = {
      namaAplikasi: form.get("namaAplikasi") ?? "",
      namaSekolah: form.get("namaSekolah") ?? "",
      subjudul: form.get("subjudul") ?? "",
      npsn: asTrimmedOrNull(form.get("npsn")),
      alamat: asTrimmedOrNull(form.get("alamat")),
      telepon: asTrimmedOrNull(form.get("telepon")),
      email: asTrimmedOrNull(form.get("email")),
      website: asTrimmedOrNull(form.get("website")),
      teksFooter: form.get("teksFooter") ?? "",
      waPrefix: form.get("waPrefix") ?? "",
      warnaTema: form.get("warnaTema") ?? "emerald",
      maintenanceMode: form.get("maintenanceMode") === "true",
      maintenanceMessage: form.get("maintenanceMessage") ?? "",
    };

    const rawLogo = form.get("logo");
    if (rawLogo instanceof File && rawLogo.size > 0) {
      logoFile = rawLogo;
    }
    const rawFavicon = form.get("favicon");
    if (rawFavicon instanceof File && rawFavicon.size > 0) {
      faviconFile = rawFavicon;
    }
    resetLogo = form.get("resetLogo") === "true";
    resetFavicon = form.get("resetFavicon") === "true";
  } else {
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Format payload JSON tidak valid." }, { status: 400 });
    }
    rawFields = body as Record<string, unknown>;
    resetLogo = Boolean(rawFields.resetLogo);
    resetFavicon = Boolean(rawFields.resetFavicon);
  }

  const parsed = systemConfigFormSchema.safeParse(rawFields);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Konfigurasi sistem tidak valid." },
      { status: 400 }
    );
  }

  let newLogo: { base64: string; mime: string } | null = null;
  let newFavicon: { base64: string; mime: string } | null = null;

  try {
    if (logoFile) {
      newLogo = await validateBrandingImage(logoFile, "logo");
    }
    if (faviconFile) {
      newFavicon = await validateBrandingImage(faviconFile, "favicon");
    }
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Berkas gambar tidak valid." },
      { status: 400 }
    );
  }

  const existing = await prisma.systemConfig.findFirst();
  const now = new Date();

  const updateData = {
    namaAplikasi: parsed.data.namaAplikasi,
    namaSekolah: parsed.data.namaSekolah,
    subjudul: parsed.data.subjudul,
    npsn: parsed.data.npsn || null,
    alamat: parsed.data.alamat || null,
    telepon: parsed.data.telepon || null,
    email: parsed.data.email || null,
    website: parsed.data.website || null,
    teksFooter: parsed.data.teksFooter,
    waPrefix: parsed.data.waPrefix,
    warnaTema: parsed.data.warnaTema,
    maintenanceMode: parsed.data.maintenanceMode,
    maintenanceMessage: parsed.data.maintenanceMessage,
    updatedById: auth.user.id,
    ...(newLogo
      ? { logoData: newLogo.base64, logoMime: newLogo.mime, logoUpdatedAt: now }
      : resetLogo
        ? { logoData: null, logoMime: null, logoUpdatedAt: now }
        : {}),
    ...(newFavicon
      ? { faviconData: newFavicon.base64, faviconMime: newFavicon.mime, faviconUpdatedAt: now }
      : resetFavicon
        ? { faviconData: null, faviconMime: null, faviconUpdatedAt: now }
        : {}),
  };

  const saved = existing
    ? await prisma.systemConfig.update({
        where: { id: existing.id },
        data: updateData,
      })
    : await prisma.systemConfig.create({
        data: updateData,
      });

  await writeAuditLog({
    userId: auth.user.id,
    aksi: existing ? "UPDATE" : "CREATE",
    entitas: "SystemConfig",
    entitasId: saved.id,
    nilaiSebelum: sanitizeSystemConfigForAudit(existing),
    nilaiSesudah: sanitizeSystemConfigForAudit(saved),
  });

  revalidatePath("/", "layout");

  return NextResponse.json({
    data: mapRecordToPublicConfig(saved),
    message: "Konfigurasi sistem berhasil disimpan.",
  });
}
