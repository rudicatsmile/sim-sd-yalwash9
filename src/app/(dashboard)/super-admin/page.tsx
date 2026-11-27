import Link from "next/link";
import { requirePageRole } from "@/lib/rbac/guard";
import { prisma } from "@/lib/db/prisma";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export default async function SuperAdminDashboardPage() {
  const user = await requirePageRole(["SUPER_ADMIN"]);

  const [
    totalUsers,
    totalSiswa,
    totalKelas,
    totalPembayaran,
    totalNotifikasi,
    totalAuditLog,
    tahunAktif,
  ] = await Promise.all([
    prisma.user.count({ where: { statusAktif: true } }),
    prisma.siswa.count(),
    prisma.kelas.count(),
    prisma.pembayaran.count(),
    prisma.notifikasi.count(),
    prisma.auditLog.count(),
    prisma.tahunAjaran.findFirst({ where: { isAktif: true } }),
  ]);

  const adminModules = [
    {
      title: "Konfigurasi Sistem & Branding",
      desc: "Ubah logo sekolah, favicon, nama aplikasi, nama sekolah, profil kop, warna tema, dan mode pemeliharaan.",
      href: "/super-admin/konfigurasi",
      cta: "Konfigurasi Sistem",
    },
    {
      title: "Manajemen Akun & Relasi Wali",
      desc: "Buat, aktifkan/nonaktifkan, reset sandi seluruh peran termasuk Super Admin, dan kelola relasi wali-siswa.",
      href: "/tu-umum/akun",
      cta: "Kelola Akun",
    },
    {
      title: "AuditLog Sistem",
      desc: "Telusuri jejak audit perubahan akun, tabungan, pembayaran, bobot nilai, dan penguncian semester.",
      href: "/super-admin/audit-log",
      cta: "Buka AuditLog",
    },
    {
      title: "Bobot & Kunci Nilai",
      desc: "Konfigurasi bobot Formatif/Sumatif/STS/SAS dan penguncian nilai akhir semester.",
      href: "/tu-umum/bobot-nilai",
      cta: "Atur Bobot",
    },
    {
      title: "Kriteria Kelulusan Tahfiz",
      desc: "Atur bobot komponen dan KKM kelulusan program Saliha & Takhossus.",
      href: "/tu-umum/tahfiz-kriteria",
      cta: "Atur Kriteria",
    },
    {
      title: "Notifikasi WhatsApp",
      desc: "Monitor antrean BullMQ, kirim ulang pesan gagal, dan atur template/pemicu WhatsApp.",
      href: "/tu-umum/notifikasi",
      cta: "Kelola Notifikasi",
    },
  ];

  const monitoringModules = [
    { title: "Data Siswa", href: "/tu-umum/siswa", role: "TU Umum" },
    { title: "Kelas, Mapel & Jadwal", href: "/tu-umum/mapel-jadwal", role: "TU Umum" },
    { title: "Tabungan Siswa", href: "/tu-umum/tabungan", role: "TU Umum" },
    { title: "Progres Pembayaran", href: "/tu-keuangan", role: "TU Keuangan" },
    { title: "Absensi Harian", href: "/guru-kelas/absensi", role: "Guru Kelas" },
    { title: "Tugas & Jurnal Kelas", href: "/guru-kelas/tugas-jurnal", role: "Guru Kelas" },
    { title: "Penilaian & Rekap Mapel", href: "/guru-bidang/penilaian", role: "Guru Bidang" },
    { title: "Keagamaan (Saliha & Takhossus)", href: "/keagamaan", role: "Tim Keagamaan" },
    { title: "Simulasi Tampilan Orang Tua", href: "/orang-tua", role: "Orang Tua" },
  ];

  return (
    <DashboardShell user={user}>
      <div className="space-y-1">
        <h1 className="text-2xl font-bold text-slate-900">Hub Super Admin</h1>
        <p className="text-sm text-slate-600">
          Administrator aplikasi dengan akses kelola akun/konfigurasi/AuditLog serta pemantauan baca-saja ke seluruh fitur. Tahun Ajaran Aktif:{" "}
          <span className="font-semibold text-emerald-800">
            {tahunAktif ? `${tahunAktif.nama} (${tahunAktif.semester})` : "Belum ditetapkan"}
          </span>
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-6">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs text-slate-500">Akun Aktif</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{totalUsers}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs text-slate-500">Siswa</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{totalSiswa}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs text-slate-500">Kelas</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{totalKelas}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs text-slate-500">Pembayaran</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{totalPembayaran}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs text-slate-500">Log WA</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{totalNotifikasi}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs text-slate-500">AuditLog</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{totalAuditLog}</p>
          </CardContent>
        </Card>
      </div>

      <div className="space-y-3">
        <h2 className="text-lg font-semibold text-slate-900">Administrasi Sistem & Konfigurasi</h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {adminModules.map((m) => (
            <Card key={m.href}>
              <CardHeader>
                <CardTitle>{m.title}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-xs text-slate-600">{m.desc}</p>
                <Button asChild size="sm">
                  <Link href={m.href}>{m.cta}</Link>
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <div className="space-y-3">
        <h2 className="text-lg font-semibold text-slate-900">
          Pemantauan Semua Fitur Operasional (Baca-Saja)
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {monitoringModules.map((m) => (
            <Card key={m.href}>
              <CardContent className="flex items-center justify-between py-4 gap-3">
                <div>
                  <p className="text-sm font-semibold text-slate-900">{m.title}</p>
                  <Badge variant="secondary">{m.role}</Badge>
                </div>
                <Button asChild size="sm" variant="outline">
                  <Link href={m.href}>Lihat</Link>
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </DashboardShell>
  );
}
