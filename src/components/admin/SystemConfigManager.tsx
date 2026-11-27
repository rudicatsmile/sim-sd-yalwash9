"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Globe,
  Image as ImageIcon,
  Palette,
  RotateCcw,
  Save,
  ShieldAlert,
  Upload,
} from "lucide-react";
import {
  DEFAULT_LOGO_PATH,
  THEME_PRESETS,
  type PublicSystemConfig,
  type ThemePresetKey,
} from "@/lib/config/system-config";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";

export function SystemConfigManager({
  initialConfig,
}: {
  initialConfig: PublicSystemConfig;
}) {
  const router = useRouter();
  const [config, setConfig] = useState<PublicSystemConfig>(initialConfig);

  const [namaAplikasi, setNamaAplikasi] = useState(initialConfig.namaAplikasi);
  const [namaSekolah, setNamaSekolah] = useState(initialConfig.namaSekolah);
  const [subjudul, setSubjudul] = useState(initialConfig.subjudul);
  const [npsn, setNpsn] = useState(initialConfig.npsn);
  const [alamat, setAlamat] = useState(initialConfig.alamat);
  const [telepon, setTelepon] = useState(initialConfig.telepon);
  const [email, setEmail] = useState(initialConfig.email);
  const [website, setWebsite] = useState(initialConfig.website);
  const [teksFooter, setTeksFooter] = useState(initialConfig.teksFooter);
  const [waPrefix, setWaPrefix] = useState(initialConfig.waPrefix);
  const [warnaTema, setWarnaTema] = useState<ThemePresetKey>(initialConfig.warnaTema);
  const [maintenanceMode, setMaintenanceMode] = useState(initialConfig.maintenanceMode);
  const [maintenanceMessage, setMaintenanceMessage] = useState(initialConfig.maintenanceMessage);

  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [resetLogo, setResetLogo] = useState(false);

  const [faviconFile, setFaviconFile] = useState<File | null>(null);
  const [faviconPreview, setFaviconPreview] = useState<string | null>(null);
  const [resetFavicon, setResetFavicon] = useState(false);

  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!logoFile) {
      setLogoPreview(null);
      return;
    }
    const url = URL.createObjectURL(logoFile);
    setLogoPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [logoFile]);

  useEffect(() => {
    if (!faviconFile) {
      setFaviconPreview(null);
      return;
    }
    const url = URL.createObjectURL(faviconFile);
    setFaviconPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [faviconFile]);

  const effectiveLogoSrc = logoPreview ?? (resetLogo ? DEFAULT_LOGO_PATH : config.logoUrl);
  const effectiveFaviconSrc =
    faviconPreview ??
    (resetFavicon ? effectiveLogoSrc : logoPreview ?? (resetLogo ? DEFAULT_LOGO_PATH : config.faviconUrl));

  const activeTheme = THEME_PRESETS[warnaTema] ?? THEME_PRESETS.emerald;

  function handleLogoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] ?? null;
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setErrorMsg("Ukuran file logo maksimal 2 MB.");
      e.target.value = "";
      return;
    }
    setErrorMsg(null);
    setResetLogo(false);
    setLogoFile(file);
  }

  function handleFaviconChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] ?? null;
    if (!file) return;
    if (file.size > 1 * 1024 * 1024) {
      setErrorMsg("Ukuran file favicon maksimal 1 MB.");
      e.target.value = "";
      return;
    }
    setErrorMsg(null);
    setResetFavicon(false);
    setFaviconFile(file);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const form = new FormData();
      form.append("namaAplikasi", namaAplikasi);
      form.append("namaSekolah", namaSekolah);
      form.append("subjudul", subjudul);
      form.append("npsn", npsn);
      form.append("alamat", alamat);
      form.append("telepon", telepon);
      form.append("email", email);
      form.append("website", website);
      form.append("teksFooter", teksFooter);
      form.append("waPrefix", waPrefix);
      form.append("warnaTema", warnaTema);
      form.append("maintenanceMode", String(maintenanceMode));
      form.append("maintenanceMessage", maintenanceMessage);
      form.append("resetLogo", String(resetLogo));
      form.append("resetFavicon", String(resetFavicon));
      if (logoFile) form.append("logo", logoFile);
      if (faviconFile) form.append("favicon", faviconFile);

      const res = await fetch("/api/konfigurasi/sistem", {
        method: "PUT",
        body: form,
      });

      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(json.error || "Gagal menyimpan konfigurasi sistem.");
        return;
      }

      const updated: PublicSystemConfig = json.data;
      setConfig(updated);
      setLogoFile(null);
      setFaviconFile(null);
      setResetLogo(false);
      setResetFavicon(false);
      setSuccessMsg(
        json.message || "Konfigurasi sistem berhasil diperbarui dan diterapkan di seluruh aplikasi."
      );
      router.refresh();
    } catch {
      setErrorMsg("Terjadi kesalahan jaringan saat menyimpan konfigurasi.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {errorMsg && <Alert variant="error">{errorMsg}</Alert>}
      {successMsg && (
        <Alert variant="success">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
        </Alert>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Kolom Kiri (Form Konfigurasi 2/3 lebar) */}
        <div className="space-y-6 lg:col-span-2">
          {/* 1. Branding Visual */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ImageIcon className="h-4 w-4 text-emerald-700" />
                Logo, Favicon & Tema Visual
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                {/* Upload Logo */}
                <div className="space-y-2.5 rounded-lg border border-slate-200 p-4 bg-slate-50/50">
                  <div className="flex items-center justify-between">
                    <Label>Logo Sekolah</Label>
                    <Badge variant={config.hasCustomLogo && !resetLogo ? "success" : "secondary"}>
                      {logoFile
                        ? "Siap Diunggah"
                        : config.hasCustomLogo && !resetLogo
                          ? "Kustom Aktif"
                          : "Bawaan"}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white p-1.5 shadow-xs">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={effectiveLogoSrc}
                        alt="Pratinjau Logo"
                        className="h-full w-full object-contain"
                      />
                    </div>
                    <div className="space-y-2 min-w-0">
                      <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 shadow-xs">
                        <Upload className="h-3.5 w-3.5" />
                        <span>Pilih Logo</span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          onChange={handleLogoChange}
                          className="sr-only"
                        />
                      </label>
                      {(config.hasCustomLogo || logoFile) && !resetLogo && (
                        <button
                          type="button"
                          onClick={() => {
                            setLogoFile(null);
                            setResetLogo(true);
                          }}
                          className="flex items-center gap-1 text-xs text-slate-500 hover:text-red-600"
                        >
                          <RotateCcw className="h-3 w-3" />
                          <span>Reset ke logo bawaan</span>
                        </button>
                      )}
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Format: PNG, JPG, atau WebP (rasio 1:1 disarankan, maks. 2 MB). Tampil di halaman Login & Sidebar.
                  </p>
                </div>

                {/* Upload Favicon */}
                <div className="space-y-2.5 rounded-lg border border-slate-200 p-4 bg-slate-50/50">
                  <div className="flex items-center justify-between">
                    <Label>Favicon Tab Browser</Label>
                    <Badge
                      variant={config.hasCustomFavicon && !resetFavicon ? "success" : "secondary"}
                    >
                      {faviconFile
                        ? "Siap Diunggah"
                        : config.hasCustomFavicon && !resetFavicon
                          ? "Kustom Aktif"
                          : "Ikuti Logo"}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white p-2 shadow-xs">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={effectiveFaviconSrc}
                        alt="Pratinjau Favicon"
                        className="h-9 w-9 object-contain"
                      />
                    </div>
                    <div className="space-y-2 min-w-0">
                      <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 shadow-xs">
                        <Upload className="h-3.5 w-3.5" />
                        <span>Pilih Favicon</span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/x-icon,.ico"
                          onChange={handleFaviconChange}
                          className="sr-only"
                        />
                      </label>
                      {(config.hasCustomFavicon || faviconFile) && !resetFavicon && (
                        <button
                          type="button"
                          onClick={() => {
                            setFaviconFile(null);
                            setResetFavicon(true);
                          }}
                          className="flex items-center gap-1 text-xs text-slate-500 hover:text-red-600"
                        >
                          <RotateCcw className="h-3 w-3" />
                          <span>Reset / ikuti logo</span>
                        </button>
                      )}
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Format: ICO, PNG, JPG, atau WebP (maks. 1 MB). Jika kosong, otomatis memakai Logo Sekolah.
                  </p>
                </div>
              </div>

              {/* Warna Tema */}
              <div className="space-y-2">
                <Label className="flex items-center gap-1.5">
                  <Palette className="h-3.5 w-3.5 text-slate-500" />
                  Warna Aksen Tema Portal
                </Label>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 md:grid-cols-5">
                  {(Object.keys(THEME_PRESETS) as ThemePresetKey[]).map((key) => {
                    const preset = THEME_PRESETS[key];
                    const selected = warnaTema === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setWarnaTema(key)}
                        className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-left text-xs transition-all cursor-pointer ${
                          selected
                            ? "border-slate-900 bg-slate-900 text-white shadow-xs"
                            : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        <span
                          className="h-3.5 w-3.5 shrink-0 rounded-full border border-white/40"
                          style={{ backgroundColor: preset.swatchHex }}
                        />
                        <span className="truncate font-medium">
                          {preset.label.split(" ")[0]} {preset.label.split(" ")[1] || ""}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* 2. Identitas Aplikasi & Profil Sekolah */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Building2 className="h-4 w-4 text-emerald-700" />
                Identitas Aplikasi & Profil Sekolah
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="namaAplikasi">Nama Aplikasi *</Label>
                  <Input
                    id="namaAplikasi"
                    value={namaAplikasi}
                    onChange={(e) => setNamaAplikasi(e.target.value)}
                    placeholder="Sistem Informasi Sekolah"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="namaSekolah">Nama Sekolah *</Label>
                  <Input
                    id="namaSekolah"
                    value={namaSekolah}
                    onChange={(e) => setNamaSekolah(e.target.value)}
                    placeholder="SD Al Wathoniyah 9"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="subjudul">Subjudul / Tagline Login</Label>
                  <Input
                    id="subjudul"
                    value={subjudul}
                    onChange={(e) => setSubjudul(e.target.value)}
                    placeholder="Jakarta Timur"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="npsn">NPSN</Label>
                  <Input
                    id="npsn"
                    value={npsn}
                    onChange={(e) => setNpsn(e.target.value)}
                    placeholder="Contoh: 2010XXXX"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="telepon">Telepon Sekolah</Label>
                  <Input
                    id="telepon"
                    value={telepon}
                    onChange={(e) => setTelepon(e.target.value)}
                    placeholder="(021) XXXXXXX"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="email">Email Resmi</Label>
                  <Input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="info@yalwash9.org"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="website">Website Sekolah</Label>
                <Input
                  id="website"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  placeholder="https://portal-sd.yalwash9.org"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="alamat">Alamat Lengkap Sekolah</Label>
                <textarea
                  id="alamat"
                  rows={2}
                  value={alamat}
                  onChange={(e) => setAlamat(e.target.value)}
                  placeholder="Jl. ... Jakarta Timur"
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="teksFooter">Teks Footer / Hak Cipta *</Label>
                <Input
                  id="teksFooter"
                  value={teksFooter}
                  onChange={(e) => setTeksFooter(e.target.value)}
                  placeholder="© 2026 SD Al Wathoniyah 9. Sistem Informasi Sekolah."
                  required
                />
              </div>
            </CardContent>
          </Card>

          {/* 3. Operasional & Maintenance Mode */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 text-amber-600" />
                Operasional, WhatsApp & Mode Pemeliharaan
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="waPrefix">Prefix Nama Sekolah pada Pesan WhatsApp *</Label>
                <Input
                  id="waPrefix"
                  value={waPrefix}
                  onChange={(e) => setWaPrefix(e.target.value)}
                  placeholder="SD Al Wathoniyah 9"
                  required
                />
                <p className="text-[11px] text-slate-500">
                  Contoh hasil pesan otomatis: <code>[{waPrefix || "SD Al Wathoniyah 9"}] Tugas Baru untuk...</code>
                </p>
              </div>

              <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-4 space-y-3">
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={maintenanceMode}
                    onChange={(e) => setMaintenanceMode(e.target.checked)}
                    className="mt-1 h-4 w-4 rounded border-slate-300 text-amber-600 focus:ring-amber-600"
                  />
                  <div className="space-y-0.5">
                    <span className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
                      Aktifkan Mode Pemeliharaan (Maintenance Mode)
                    </span>
                    <p className="text-xs text-slate-600">
                      Saat aktif, hanya <strong>Super Admin</strong> yang dapat masuk dan mengakses portal.
                      Pengguna peran lain akan dialihkan ke halaman informasi pemeliharaan.
                    </p>
                  </div>
                </label>

                {maintenanceMode && (
                  <Alert variant="warning">
                    <div className="flex items-center gap-2 text-xs">
                      <AlertTriangle className="h-4 w-4 shrink-0" />
                      <span>
                        Pastikan Anda menonaktifkan kembali opsi ini setelah proses pemeliharaan selesai.
                      </span>
                    </div>
                  </Alert>
                )}

                <div className="space-y-1.5">
                  <Label htmlFor="maintenanceMessage">Pesan Halaman Pemeliharaan *</Label>
                  <textarea
                    id="maintenanceMessage"
                    rows={2}
                    value={maintenanceMessage}
                    onChange={(e) => setMaintenanceMessage(e.target.value)}
                    required
                    className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Kolom Kanan (Pratinjau Real-Time & Simpan) */}
        <div className="space-y-6">
          <div className="sticky top-6 space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-sm">
                  <Globe className="h-4 w-4 text-slate-500" />
                  Pratinjau Langsung (Live Preview)
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Preview Tab Browser */}
                <div className="space-y-1">
                  <p className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                    Tab Browser
                  </p>
                  <div className="flex items-center gap-2 rounded-t-lg border border-slate-200 bg-slate-100 px-3 py-2 text-xs text-slate-700">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={effectiveFaviconSrc}
                      alt="Favicon"
                      className="h-4 w-4 shrink-0 object-contain"
                    />
                    <span className="truncate font-medium">
                      {namaAplikasi || "Sistem Informasi Sekolah"} - {namaSekolah || "SD Al Wathoniyah 9"}
                    </span>
                  </div>
                </div>

                {/* Preview Sidebar */}
                <div className="space-y-1">
                  <p className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                    Header Sidebar
                  </p>
                  <div className="rounded-lg border border-slate-200 bg-white p-3 space-y-2.5">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white p-0.5">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={effectiveLogoSrc}
                          alt="Logo Sidebar"
                          className="h-full w-full object-contain"
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 truncate">
                          {namaSekolah || "SD Al Wathoniyah 9"}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate">
                          {namaAplikasi || "Sistem Informasi Sekolah"}
                        </p>
                      </div>
                    </div>
                    <div className={`rounded-md px-2.5 py-1.5 text-xs font-medium ${activeTheme.sidebarActiveClass}`}>
                      Menu Aktif ({activeTheme.label.split(" ")[0]})
                    </div>
                  </div>
                </div>

                {/* Preview Header Login */}
                <div className="space-y-1">
                  <p className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                    Halaman Login
                  </p>
                  <div className={`rounded-lg border border-slate-200 p-4 text-center space-y-1.5 ${activeTheme.loginBgClass}`}>
                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-white p-1.5 shadow-xs border border-slate-200">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={effectiveLogoSrc}
                        alt="Logo Login"
                        className="h-full w-full object-contain"
                      />
                    </div>
                    <p className="text-xs font-bold text-slate-900">
                      {namaAplikasi || "Sistem Informasi Sekolah"}
                    </p>
                    <p className="text-[11px] font-semibold text-slate-700">
                      {namaSekolah || "SD Al Wathoniyah 9"}
                    </p>
                    {subjudul && <p className="text-[10px] text-slate-500">{subjudul}</p>}
                  </div>
                </div>

                <Button type="submit" className="w-full" disabled={saving}>
                  <Save className="h-4 w-4" />
                  {saving ? "Menyimpan Konfigurasi..." : "Simpan Konfigurasi Sistem"}
                </Button>

                {config.updatedAt && (
                  <p className="text-center text-[11px] text-slate-400">
                    Pembaruan terakhir: {new Date(config.updatedAt).toLocaleString("id-ID")}
                  </p>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </form>
  );
}
