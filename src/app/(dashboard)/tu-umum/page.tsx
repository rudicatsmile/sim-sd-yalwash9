import { requirePageRole } from "@/lib/rbac/guard";
import { prisma } from "@/lib/db/prisma";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default async function TuUmumDashboardPage() {
  const user = await requirePageRole(["TU_UMUM", "SUPER_ADMIN"]);

  const [totalSiswa, totalKelas, totalMapel, totalUser, tahunAktif] = await Promise.all([
    prisma.siswa.count(),
    prisma.kelas.count(),
    prisma.mataPelajaran.count(),
    prisma.user.count({ where: { statusAktif: true } }),
    prisma.tahunAjaran.findFirst({ where: { isAktif: true } }),
  ]);

  return (
    <DashboardShell user={user}>
      <div className="space-y-1">
        <h1 className="text-2xl font-bold text-slate-900">Dashboard TU Umum</h1>
        <p className="text-sm text-slate-600">
          Tahun Ajaran Aktif:{" "}
          <span className="font-semibold text-emerald-800">
            {tahunAktif ? `${tahunAktif.nama} (${tahunAktif.semester})` : "Belum ditetapkan"}
          </span>
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-slate-500 font-medium">Total Siswa</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-slate-900">{totalSiswa}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-slate-500 font-medium">Total Kelas</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-slate-900">{totalKelas}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-slate-500 font-medium">Mata Pelajaran</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-slate-900">{totalMapel}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-slate-500 font-medium">Akun Aktif</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-slate-900">{totalUser}</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Data Siswa & Impor</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-slate-600">
              Kelola data master siswa (NIS/NISN unik) serta impor massal CSV/Excel dengan laporan baris gagal.
            </p>
            <Button asChild size="sm">
              <Link href="/tu-umum/siswa">Buka Data Siswa</Link>
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Kelas, Mapel & Jadwal</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-slate-600">
              Atur tahun ajaran, kelas, wali kelas, mata pelajaran, dan jadwal anti-bentrok.
            </p>
            <Button asChild size="sm">
              <Link href="/tu-umum/mapel-jadwal">Buka Mapel & Jadwal</Link>
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Manajemen Akun & Wali</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-slate-600">
              Buat akun peran, nonaktifkan atau reset kata sandi, serta hubungkan akun Orang Tua ke siswa.
            </p>
            <Button asChild size="sm">
              <Link href="/tu-umum/akun">Buka Akun & Wali</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </DashboardShell>
  );
}
