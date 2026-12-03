"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { Peran } from "@prisma/client";
import {
  AlertTriangle,
  BookOpen,
  CalendarClock,
  Eye,
  FileText,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  School,
  Settings,
  ShieldCheck,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useSystemConfig } from "@/components/providers/SystemConfigProvider";
import { DEFAULT_LOGO_PATH, getThemePreset } from "@/lib/config/system-config";

interface NavItem {
  href: string;
  label: string;
  icon: React.ReactNode;
}

const ROLE_MENUS: Record<Peran, NavItem[]> = {
  SUPER_ADMIN: [
    { href: "/super-admin", label: "Hub Super Admin", icon: <ShieldCheck className="h-4 w-4" /> },
    {
      href: "/super-admin/konfigurasi",
      label: "Konfigurasi Sistem",
      icon: <Settings className="h-4 w-4" />,
    },
    { href: "/super-admin/audit-log", label: "AuditLog Sistem", icon: <FileText className="h-4 w-4" /> },
    { href: "/tu-umum/akun", label: "Kelola Akun & Wali", icon: <Users className="h-4 w-4" /> },
    { href: "/tu-umum/bobot-nilai", label: "Bobot & Kunci Nilai", icon: <BookOpen className="h-4 w-4" /> },
    { href: "/tu-umum/tahfiz-kriteria", label: "Kriteria Tahfiz", icon: <School className="h-4 w-4" /> },
    { href: "/tu-umum/notifikasi", label: "Notifikasi WhatsApp", icon: <CalendarClock className="h-4 w-4" /> },
    { href: "/tu-umum/siswa", label: "Pantau Siswa", icon: <Eye className="h-4 w-4" /> },
    { href: "/tu-umum/mapel-jadwal", label: "Pantau Mapel & Jadwal", icon: <Eye className="h-4 w-4" /> },
    { href: "/tu-keuangan/tabungan", label: "Pantau Tabungan", icon: <Eye className="h-4 w-4" /> },
    { href: "/tu-keuangan", label: "Pantau Pembayaran", icon: <Eye className="h-4 w-4" /> },
    { href: "/guru-kelas/absensi", label: "Pantau Absensi", icon: <Eye className="h-4 w-4" /> },
    { href: "/guru-kelas/tugas-jurnal", label: "Pantau Tugas & Jurnal", icon: <Eye className="h-4 w-4" /> },
    { href: "/guru-bidang/penilaian", label: "Pantau Penilaian", icon: <Eye className="h-4 w-4" /> },
    { href: "/keagamaan", label: "Pantau Keagamaan", icon: <Eye className="h-4 w-4" /> },
    { href: "/orang-tua", label: "Pantau Tampilan Ortu", icon: <Eye className="h-4 w-4" /> },
  ],
  TU_UMUM: [
    { href: "/tu-umum", label: "Ringkasan TU", icon: <LayoutDashboard className="h-4 w-4" /> },
    { href: "/tu-umum/siswa", label: "Data Siswa & Impor", icon: <GraduationCap className="h-4 w-4" /> },
    { href: "/tu-umum/mapel-jadwal", label: "Kelas, Mapel & Jadwal", icon: <CalendarClock className="h-4 w-4" /> },
    { href: "/tu-umum/bobot-nilai", label: "Bobot & Kunci Nilai", icon: <BookOpen className="h-4 w-4" /> },
    { href: "/tu-umum/tahfiz-kriteria", label: "Kriteria Kelulusan Tahfiz", icon: <School className="h-4 w-4" /> },
    { href: "/tu-umum/notifikasi", label: "Notifikasi WhatsApp", icon: <CalendarClock className="h-4 w-4" /> },
    { href: "/tu-umum/akun", label: "Akun & Relasi Wali", icon: <Users className="h-4 w-4" /> },
  ],
  TU_KEUANGAN: [
    { href: "/tu-keuangan", label: "Progres Pembayaran", icon: <Wallet className="h-4 w-4" /> },
    { href: "/tu-keuangan/tabungan", label: "Edit & Validasi Tabungan", icon: <Wallet className="h-4 w-4" /> },
  ],
  GURU_KELAS: [
    { href: "/guru-kelas", label: "Dashboard Kelas", icon: <School className="h-4 w-4" /> },
    { href: "/guru-kelas/absensi", label: "Absensi Harian", icon: <Users className="h-4 w-4" /> },
    { href: "/guru-kelas/tabungan", label: "Tabungan Siswa", icon: <Wallet className="h-4 w-4" /> },
    { href: "/guru-kelas/tugas-jurnal", label: "Tugas & Jurnal", icon: <BookOpen className="h-4 w-4" /> },
    { href: "/guru-kelas/penilaian", label: "Penilaian & Rekap", icon: <GraduationCap className="h-4 w-4" /> },
  ],
  GURU_BIDANG: [
    { href: "/guru-bidang", label: "Dashboard Mapel", icon: <BookOpen className="h-4 w-4" /> },
    { href: "/guru-bidang/tugas-jurnal", label: "Tugas & Jurnal", icon: <CalendarClock className="h-4 w-4" /> },
    { href: "/guru-bidang/penilaian", label: "Penilaian & Rekap", icon: <GraduationCap className="h-4 w-4" /> },
  ],
  TIM_KEAGAMAAN: [
    { href: "/keagamaan", label: "Program Keagamaan", icon: <BookOpen className="h-4 w-4" /> },
  ],
  ORANG_TUA: [
    { href: "/orang-tua", label: "Pantauan Anak", icon: <Users className="h-4 w-4" /> },
  ],
};

const ROLE_BADGE_LABEL: Record<Peran, string> = {
  SUPER_ADMIN: "Super Admin",
  TU_UMUM: "TU Umum",
  TU_KEUANGAN: "TU Keuangan",
  GURU_KELAS: "Guru Kelas",
  GURU_BIDANG: "Guru Bidang",
  TIM_KEAGAMAAN: "Tim Keagamaan",
  ORANG_TUA: "Orang Tua / Wali",
};

export function DashboardShell({
  user,
  children,
}: {
  user: { id: string; nama: string; username: string; peran: Peran };
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const sysConfig = useSystemConfig();
  const theme = getThemePreset(sysConfig.warnaTema);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const navItems = ROLE_MENUS[user.peran] ?? [];

  async function handleLogout() {
    setLoggingOut(true);
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  const handleLogoError = (e: React.SyntheticEvent<HTMLImageElement>) => {
    if (!e.currentTarget.src.endsWith(DEFAULT_LOGO_PATH)) {
      e.currentTarget.src = DEFAULT_LOGO_PATH;
    }
  };

  const navContent = (
    <div className="flex h-full flex-col justify-between p-4 overflow-y-auto">
      <div className="space-y-5">
        <div className="flex items-center gap-2.5 px-2">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white border border-slate-200 p-0.5 shadow-xs">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={sysConfig.logoUrl}
              alt={`Logo ${sysConfig.namaSekolah}`}
              onError={handleLogoError}
              className="h-full w-full object-contain"
            />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold text-slate-900 leading-tight truncate">
              {sysConfig.namaSekolah}
            </p>
            <p className="text-xs text-slate-500 truncate">{sysConfig.namaAplikasi}</p>
          </div>
        </div>

        <nav className="space-y-1">
          {navItems.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  active
                    ? theme.sidebarActiveClass
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                )}
              >
                {item.icon}
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-slate-200 pt-4 mt-4 space-y-3">
        <div className="px-2 space-y-1">
          <p className="text-sm font-semibold text-slate-900 truncate">{user.nama}</p>
          <Badge>{ROLE_BADGE_LABEL[user.peran]}</Badge>
        </div>
        <Button
          variant="outline"
          size="sm"
          className="w-full justify-start text-red-600 hover:text-red-700 hover:bg-red-50 border-red-200"
          onClick={handleLogout}
          disabled={loggingOut}
        >
          <LogOut className="h-4 w-4" />
          {loggingOut ? "Keluar..." : "Keluar"}
        </Button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-slate-50">
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 md:hidden">
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-white border border-slate-200 p-0.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={sysConfig.logoUrl}
              alt={`Logo ${sysConfig.namaSekolah}`}
              onError={handleLogoError}
              className="h-full w-full object-contain"
            />
          </div>
          <span className="text-sm font-semibold text-slate-900 truncate">
            {sysConfig.namaSekolah}
          </span>
        </div>
        <Button
          variant="ghost"
          size="sm"
          aria-label="Buka menu navigasi"
          onClick={() => setMobileOpen((prev) => !prev)}
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </Button>
      </header>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex md:hidden">
          <div className="fixed inset-0 bg-slate-900/40" onClick={() => setMobileOpen(false)} />
          <aside className="relative z-50 w-72 max-w-[80vw] bg-white shadow-xl">
            {navContent}
          </aside>
        </div>
      )}

      <aside className="hidden md:block md:w-64 md:shrink-0 border-r border-slate-200 bg-white">
        <div className="sticky top-0 h-screen">{navContent}</div>
      </aside>

      <main className="flex-1 min-w-0 flex flex-col justify-between p-4 sm:p-6 lg:p-8">
        <div className="mx-auto w-full max-w-6xl space-y-6">
          {sysConfig.maintenanceMode && user.peran === "SUPER_ADMIN" && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs text-amber-900">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
                <span>
                  <strong>Mode Pemeliharaan Aktif:</strong> Pengguna selain Super Admin sementara
                  tidak dapat mengakses portal.
                </span>
              </div>
              <Link
                href="/super-admin/konfigurasi"
                className="font-semibold underline hover:text-amber-700"
              >
                Kelola Pengaturan
              </Link>
            </div>
          )}
          {children}
        </div>

        <footer className="mx-auto mt-10 w-full max-w-6xl border-t border-slate-200 pt-4 text-xs text-slate-500 flex flex-wrap items-center justify-between gap-2">
          <span>{sysConfig.teksFooter}</span>
          {(sysConfig.npsn || sysConfig.telepon || sysConfig.email) && (
            <span className="text-slate-400">
              {[
                sysConfig.npsn ? `NPSN: ${sysConfig.npsn}` : "",
                sysConfig.telepon,
                sysConfig.email,
              ]
                .filter(Boolean)
                .join(" • ")}
            </span>
          )}
        </footer>
      </main>
    </div>
  );
}
