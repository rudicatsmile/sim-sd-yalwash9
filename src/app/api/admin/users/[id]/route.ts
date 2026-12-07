import { NextResponse, type NextRequest } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { requireApiAuth } from "@/lib/rbac/guard";
import { updateUserSchema } from "@/lib/validators/fase1";
import { formatDeleteBlockingReasons } from "@/lib/validators/delete-guards";
import { writeAuditLog } from "@/lib/audit/audit";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(req, ["TU_UMUM", "SUPER_ADMIN"]);
  if ("error" in auth) return auth.error;

  const { id } = await context.params;
  const body = await req.json().catch(() => null);
  const parsed = updateUserSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Data pembaruan akun tidak valid." },
      { status: 400 }
    );
  }

  const existing = await prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      username: true,
      nama: true,
      kontak: true,
      peran: true,
      statusAktif: true,
      waConsent: true,
    },
  });

  if (!existing) {
    return NextResponse.json({ error: "Akun tidak ditemukan." }, { status: 404 });
  }

  // Pencegahan eskalasi hak akses: TU Umum tidak boleh menyentuh akun SUPER_ADMIN atau mengangkat peran menjadi SUPER_ADMIN
  if (
    auth.user.peran === "TU_UMUM" &&
    (existing.peran === "SUPER_ADMIN" || parsed.data.peran === "SUPER_ADMIN")
  ) {
    return NextResponse.json(
      { error: "Hanya Super Admin yang berwenang mengelola akun Super Admin." },
      { status: 403 }
    );
  }

  if (id === auth.user.id && parsed.data.statusAktif === false) {
    return NextResponse.json(
      { error: "Anda tidak dapat menonaktifkan akun yang sedang dipakai." },
      { status: 400 }
    );
  }

  if (id === auth.user.id && parsed.data.peran && parsed.data.peran !== existing.peran) {
    return NextResponse.json(
      { error: "Anda tidak dapat mengubah peran akun yang sedang dipakai sendiri." },
      { status: 400 }
    );
  }

  const updated = await prisma.user.update({
    where: { id },
    data: {
      nama: parsed.data.nama,
      kontak: parsed.data.kontak === undefined ? undefined : parsed.data.kontak || null,
      peran: parsed.data.peran,
      statusAktif: parsed.data.statusAktif,
      waConsent: parsed.data.waConsent,
      waConsentAt:
        parsed.data.waConsent === true
          ? new Date()
          : parsed.data.waConsent === false
            ? null
            : undefined,
    },
    select: {
      id: true,
      username: true,
      nama: true,
      kontak: true,
      peran: true,
      statusAktif: true,
      waConsent: true,
    },
  });

  await writeAuditLog({
    userId: auth.user.id,
    aksi: "UPDATE",
    entitas: "User",
    entitasId: id,
    nilaiSebelum: existing,
    nilaiSesudah: updated,
  });

  return NextResponse.json({ data: updated });
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(req, ["TU_UMUM", "SUPER_ADMIN"]);
  if ("error" in auth) return auth.error;

  const { id } = await context.params;
  if (id === auth.user.id) {
    return NextResponse.json(
      { error: "Anda tidak dapat menghapus akun yang sedang dipakai." },
      { status: 400 }
    );
  }

  const existing = await prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      username: true,
      nama: true,
      peran: true,
      _count: {
        select: {
          jadwalMengajar: true,
          absensiDicatat: true,
          tabunganDicatat: true,
          pembayaranDicatat: true,
          tugasDibuat: true,
          jurnalDibuat: true,
          formatifDiinput: true,
          sumatifDiinput: true,
          stsDiinput: true,
          sasDiinput: true,
          setoranSaliha: true,
          ujianSaliha: true,
          pembelajaranTakhossus: true,
          ujianTakhossus: true,
        },
      },
    },
  });

  if (!existing) {
    return NextResponse.json({ error: "Akun tidak ditemukan." }, { status: 404 });
  }

  if (auth.user.peran === "TU_UMUM" && existing.peran === "SUPER_ADMIN") {
    return NextResponse.json(
      { error: "Hanya Super Admin yang berwenang menghapus akun Super Admin." },
      { status: 403 }
    );
  }

  if (existing.peran === "SUPER_ADMIN") {
    const superAdminCount = await prisma.user.count({ where: { peran: "SUPER_ADMIN" } });
    if (superAdminCount <= 1) {
      return NextResponse.json(
        { error: "Tidak dapat menghapus satu-satunya akun Super Admin yang tersisa." },
        { status: 409 }
      );
    }
  }

  const c = existing._count;
  const totalNilai = c.formatifDiinput + c.sumatifDiinput + c.stsDiinput + c.sasDiinput;
  const totalKeagamaan =
    c.setoranSaliha + c.ujianSaliha + c.pembelajaranTakhossus + c.ujianTakhossus;

  const blockingMessage = formatDeleteBlockingReasons(
    `Akun "${existing.nama}" (${existing.username})`,
    [
      { count: c.jadwalMengajar, label: "jadwal pelajaran" },
      { count: c.absensiDicatat, label: "catatan absensi" },
      { count: c.tabunganDicatat, label: "transaksi tabungan" },
      { count: c.pembayaranDicatat, label: "transaksi pembayaran" },
      { count: c.tugasDibuat, label: "tugas siswa" },
      { count: c.jurnalDibuat, label: "jurnal mengajar" },
      { count: totalNilai, label: "data nilai siswa" },
      { count: totalKeagamaan, label: "catatan keagamaan/tahfiz" },
    ]
  );

  if (blockingMessage) {
    return NextResponse.json(
      {
        error: `${blockingMessage} Gunakan tombol Nonaktifkan agar histori sekolah tetap terjaga.`,
      },
      { status: 409 }
    );
  }

  try {
    await prisma.user.delete({ where: { id } });

    await writeAuditLog({
      userId: auth.user.id,
      aksi: "DELETE",
      entitas: "User",
      entitasId: id,
      nilaiSebelum: {
        username: existing.username,
        nama: existing.nama,
        peran: existing.peran,
      },
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError) {
      if (err.code === "P2003") {
        return NextResponse.json(
          {
            error: `Akun "${existing.username}" masih terhubung dengan data transaksi sekolah. Nonaktifkan akun saja agar histori tetap terjaga.`,
          },
          { status: 409 }
        );
      }
      if (err.code === "P2025") {
        return NextResponse.json({ error: "Akun sudah dihapus atau tidak ditemukan." }, { status: 404 });
      }
    }
    return NextResponse.json(
      { error: "Terjadi kesalahan server saat menghapus akun pengguna." },
      { status: 500 }
    );
  }
}
