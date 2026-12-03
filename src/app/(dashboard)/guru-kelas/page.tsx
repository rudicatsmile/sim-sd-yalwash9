import Link from "next/link";
import { requirePageRole } from "@/lib/rbac/guard";
import { prisma } from "@/lib/db/prisma";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default async function GuruKelasPage() {
  const user = await requirePageRole(["GURU_KELAS", "SUPER_ADMIN"]);
  const kelasAmpuan = await prisma.kelas.findMany({
    where: user.peran === "SUPER_ADMIN" ? undefined : { waliKelasId: user.id },
    include: { _count: { select: { siswa: true } }, tahunAjaran: true },
    orderBy: [{ nama: "asc" }],
  });

  return (
    <DashboardShell user={user}>
      <div className="space-y-1">
        <h1 className="text-2xl font-bold text-slate-900">Dashboard Guru Kelas</h1>
        <p className="text-sm text-slate-600">
          Kelola absensi harian, setoran tabungan, tugas, dan jurnal mengajar kelas perwalian Anda.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Kelas Perwalian Anda (FR-GK-01)</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {kelasAmpuan.length === 0 ? (
            <p className="text-sm text-slate-500">Belum ada kelas yang ditugaskan.</p>
          ) : (
            kelasAmpuan.map((k) => (
              <div
                key={k.id}
                className="flex items-center justify-between rounded-lg border border-slate-200 p-3"
              >
                <div>
                  <p className="font-semibold text-slate-900">
                    Kelas {k.nama} (Jenjang {k.jenjang})
                  </p>
                  <p className="text-xs text-slate-500">
                    {k.tahunAjaran.nama} - {k.tahunAjaran.semester}
                  </p>
                </div>
                <span className="text-sm font-medium text-emerald-700">
                  {k._count.siswa} Siswa
                </span>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader>
            <CardTitle>Absensi Harian</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-slate-600">
              Input absensi massal per kelas (Hadir, Izin, Sakit) beserta rekap otomatis.
            </p>
            <Button asChild size="sm">
              <Link href="/guru-kelas/absensi">Buka Absensi</Link>
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Tabungan Siswa</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-slate-600">
              Catat setoran tabungan siswa secara kronologis untuk dicek TU Umum.
            </p>
            <Button asChild size="sm">
              <Link href="/guru-kelas/tabungan">Buka Tabungan</Link>
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Tugas & Jurnal</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-slate-600">
              Buat tugas kelas (dengan lampiran media) serta jurnal mengajar harian.
            </p>
            <Button asChild size="sm">
              <Link href="/guru-kelas/tugas-jurnal">Buka Tugas & Jurnal</Link>
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Penilaian & Rekap</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-slate-600">
              Input nilai Formatif, Sumatif Harian, STS, dan SAS serta pantau rekap otomatis.
            </p>
            <Button asChild size="sm">
              <Link href="/guru-kelas/penilaian">Buka Penilaian & Rekap</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </DashboardShell>
  );
}
