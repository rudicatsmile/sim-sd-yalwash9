import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireApiAuth } from "@/lib/rbac/guard";
import { verifyTeacherClassSubjectScope } from "@/lib/rbac/teacher-scope";
import { tugasSchema } from "@/lib/validators/fase2";
import { getFileStorage } from "@/lib/storage/storage";
import { queueTaskNotifications } from "@/lib/queue/whatsapp-queue";

export async function GET(req: NextRequest) {
  const auth = await requireApiAuth(req, ["GURU_KELAS", "GURU_BIDANG", "SUPER_ADMIN"]);
  if ("error" in auth) return auth.error;

  const kelasId = req.nextUrl.searchParams.get("kelasId");
  const mapelId = req.nextUrl.searchParams.get("mapelId");

  let whereClause: Record<string, unknown> = {
    ...(kelasId ? { kelasId } : {}),
    ...(mapelId ? { mapelId } : {}),
  };

  if (auth.user.peran === "GURU_KELAS") {
    whereClause = {
      ...whereClause,
      kelas: { waliKelasId: auth.user.id },
    };
  } else if (auth.user.peran === "GURU_BIDANG") {
    const jadwals = await prisma.jadwalMapel.findMany({
      where: { guruId: auth.user.id },
      select: { kelasId: true, mapelId: true },
    });
    if (jadwals.length === 0) {
      return NextResponse.json({ data: [] });
    }
    whereClause = {
      ...whereClause,
      OR: jadwals.map((j) => ({ kelasId: j.kelasId, mapelId: j.mapelId })),
    };
  }

  const list = await prisma.tugas.findMany({
    where: whereClause,
    include: {
      kelas: { select: { id: true, nama: true, waliKelasId: true } },
      mapel: { select: { id: true, nama: true } },
      pembuat: { select: { id: true, nama: true } },
      notifikasi: {
        select: { id: true, status: true, nomorTujuan: true, messageId: true, lastError: true },
      },
    },
    orderBy: [{ createdAt: "desc" }],
  });

  return NextResponse.json({ data: list });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiAuth(req, ["GURU_KELAS", "GURU_BIDANG"]);
  if ("error" in auth) return auth.error;

  const contentType = req.headers.get("content-type") || "";
  let rawFields: Record<string, unknown> = {};
  let uploadedFile: File | null = null;

  if (contentType.includes("multipart/form-data")) {
    const fd = await req.formData().catch(() => null);
    if (!fd) {
      return NextResponse.json({ error: "Payload form-data tidak valid." }, { status: 400 });
    }
    rawFields = {
      judul: fd.get("judul"),
      mapelId: fd.get("mapelId"),
      kelasId: fd.get("kelasId"),
      tenggat: fd.get("tenggat"),
      instruksi: fd.get("instruksi"),
    };
    const fileEntry = fd.get("media");
    if (fileEntry instanceof File && fileEntry.size > 0) {
      uploadedFile = fileEntry;
    }
  } else {
    rawFields = (await req.json().catch(() => null)) ?? {};
  }

  const parsed = tugasSchema.safeParse(rawFields);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Data tugas tidak valid." },
      { status: 400 }
    );
  }

  const scope = await verifyTeacherClassSubjectScope({
    user: auth.user,
    kelasId: parsed.data.kelasId,
    mapelId: parsed.data.mapelId,
  });
  if (!scope.allowed) {
    return NextResponse.json({ error: scope.reason }, { status: 403 });
  }

  let storedMedia: { key: string; originalName: string; mimeType: string } | null = null;
  if (uploadedFile) {
    try {
      storedMedia = await getFileStorage().save(uploadedFile);
    } catch (err) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "Gagal menyimpan berkas media." },
        { status: 400 }
      );
    }
  }

  // 1. Simpan Tugas lebih dulu (FR-WA-01)
  const created = await prisma.tugas.create({
    data: {
      judul: parsed.data.judul,
      mapelId: parsed.data.mapelId,
      kelasId: parsed.data.kelasId,
      tenggat: new Date(parsed.data.tenggat),
      instruksi: parsed.data.instruksi,
      mediaKey: storedMedia?.key ?? null,
      mediaName: storedMedia?.originalName ?? null,
      mediaMime: storedMedia?.mimeType ?? null,
      pembuatId: auth.user.id,
      peranPembuat: auth.user.peran,
    },
    include: {
      kelas: { select: { id: true, nama: true } },
      mapel: { select: { id: true, nama: true } },
    },
  });

  // 2. Buat antrean notifikasi WA secara terpisah; kegagalan tidak membatalkan tugas (FR-WA-01 & FR-WA-02)
  let notifSummary = { createdCount: 0, queuedCount: 0 };
  try {
    notifSummary = await queueTaskNotifications({
      event: "CREATED",
      tugasId: created.id,
      judul: created.judul,
      kelasId: created.kelasId,
      kelasNama: created.kelas.nama,
      mapelNama: created.mapel.nama,
      tenggat: created.tenggat,
    });
  } catch {
    // Kegagalan antrean tidak boleh membatalkan data tugas
  }

  return NextResponse.json({ data: created, notifikasi: notifSummary }, { status: 201 });
}
