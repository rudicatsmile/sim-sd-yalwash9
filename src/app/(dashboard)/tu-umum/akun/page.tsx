import { requirePageRole } from "@/lib/rbac/guard";
import { prisma } from "@/lib/db/prisma";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { AkunWaliManager } from "@/components/tu/AkunWaliManager";

export const dynamic = "force-dynamic";

export default async function TuAkunPage() {
  const user = await requirePageRole(["TU_UMUM", "SUPER_ADMIN"]);

  const [users, relasi, siswaList] = await Promise.all([
    prisma.user.findMany({
      select: {
        id: true,
        username: true,
        nama: true,
        kontak: true,
        peran: true,
        statusAktif: true,
        waConsent: true,
      },
      orderBy: [{ peran: "asc" }, { nama: "asc" }],
    }),
    prisma.relasiWaliSiswa.findMany({
      include: {
        user: { select: { id: true, username: true, nama: true } },
        siswa: {
          select: {
            id: true,
            nis: true,
            nama: true,
            kelas: { select: { nama: true } },
          },
        },
      },
      orderBy: [{ createdAt: "desc" }],
    }),
    prisma.siswa.findMany({
      select: {
        id: true,
        nis: true,
        nama: true,
        kelas: { select: { nama: true } },
      },
      orderBy: [{ nama: "asc" }],
    }),
  ]);

  return (
    <DashboardShell user={user}>
      <div className="space-y-1">
        <h1 className="text-2xl font-bold text-slate-900">Manajemen Akun & Relasi Wali</h1>
        <p className="text-sm text-slate-600">
          Kelola akun pengguna per peran dan tautkan akun Orang Tua ke siswa yang berhak diakses.
        </p>
      </div>
      <AkunWaliManager
        initialUsers={users}
        initialRelasi={relasi}
        siswaList={siswaList.map((s) => ({
          id: s.id,
          nis: s.nis,
          nama: s.nama,
          kelasNama: s.kelas?.nama ?? "-",
        }))}
        currentUserId={user.id}
        currentUserRole={user.peran}
      />
    </DashboardShell>
  );
}
