"use client";

import React, { useEffect, useRef, useState } from "react";
import { Download, FileSpreadsheet, Pencil, Trash2, Upload, X } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { createUserSchema, PERAN_VALUES } from "@/lib/validators/fase1";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SelectField } from "@/components/ui/select-field";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { SiswaPicker } from "@/components/ui/siswa-picker";

type CreateUserValues = z.infer<typeof createUserSchema>;

interface UserRow {
  id: string;
  username: string;
  nama: string;
  kontak: string | null;
  peran: string;
  statusAktif: boolean;
  waConsent: boolean;
}

interface SiswaOption {
  id: string;
  nis: string;
  nama: string;
  kelasNama: string;
}

interface RelasiRow {
  id: string;
  hubungan: string;
  user: { id: string; username: string; nama: string };
  siswa: { id: string; nis: string; nama: string; kelas: { nama: string } | null };
}

interface UserImportReport {
  totalBaris: number;
  berhasilCount: number;
  relasiCount: number;
  gagalCount: number;
  barisGagal: Array<{ baris: number; username: string; nama: string; alasan: string }>;
}

export function AkunWaliManager({
  initialUsers,
  initialRelasi,
  siswaList,
  currentUserId,
  currentUserRole,
}: {
  initialUsers: UserRow[];
  initialRelasi: RelasiRow[];
  siswaList: SiswaOption[];
  currentUserId?: string;
  currentUserRole: string;
}) {
  const [users, setUsers] = useState(initialUsers);
  const [relasiList, setRelasiList] = useState(initialRelasi);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const feedbackRef = useRef<HTMLDivElement>(null);

  // Edit User Modal State
  const [editingUser, setEditingUser] = useState<UserRow | null>(null);
  const [editNama, setEditNama] = useState("");
  const [editKontak, setEditKontak] = useState("");
  const [editPeran, setEditPeran] = useState("ORANG_TUA");
  const [editStatusAktif, setEditStatusAktif] = useState(true);
  const [editWaConsent, setEditWaConsent] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);
  const [editSubmitting, setEditSubmitting] = useState(false);

  // Import User Modal State
  const [openImportModal, setOpenImportModal] = useState(false);
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importing, setImporting] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [importReport, setImportReport] = useState<UserImportReport | null>(null);

  useEffect(() => {
    if (error || success) {
      feedbackRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, [error, success]);

  // Relasi Wali State
  const [relUserId, setRelUserId] = useState(
    initialUsers.find((u) => u.peran === "ORANG_TUA")?.id ?? ""
  );
  const [relSiswaId, setRelSiswaId] = useState(siswaList[0]?.id ?? "");
  const [relHubungan, setRelHubungan] = useState("AYAH");

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(createUserSchema),
    mode: "onChange",
    defaultValues: { peran: "ORANG_TUA" as const, waConsent: false },
  });

  async function refreshAll() {
    const [rU, rR] = await Promise.all([
      fetch("/api/admin/users").then((r) => r.json()),
      fetch("/api/relasi-wali").then((r) => r.json()),
    ]);
    if (rU.data) setUsers(rU.data);
    if (rR.data) setRelasiList(rR.data);
  }

  async function onCreateUser(values: CreateUserValues) {
    setError(null);
    setSuccess(null);
    const res = await fetch("/api/admin/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(json.error || "Gagal membuat akun.");
      return;
    }
    setSuccess(`Akun ${json.data.username} berhasil dibuat.`);
    reset({ peran: "ORANG_TUA", waConsent: false });
    await refreshAll();
  }

  async function toggleStatus(u: UserRow) {
    setError(null);
    setSuccess(null);
    const res = await fetch(`/api/admin/users/${u.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ statusAktif: !u.statusAktif }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(json.error || "Gagal mengubah status akun.");
      return;
    }
    setSuccess(`Status akun ${u.username} berhasil diperbarui.`);
    await refreshAll();
  }

  async function handleResetPassword(u: UserRow) {
    const newPassword = window.prompt(
      `Masukkan kata sandi baru untuk ${u.username} (minimal 8 karakter):`
    );
    if (!newPassword) return;
    setError(null);
    setSuccess(null);
    const res = await fetch(`/api/admin/users/${u.id}/reset-password`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: newPassword }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(json.error || "Gagal mereset kata sandi.");
      return;
    }
    setSuccess(`Kata sandi untuk ${u.username} berhasil direset.`);
  }

  function startEditUser(u: UserRow) {
    setEditingUser(u);
    setEditNama(u.nama);
    setEditKontak(u.kontak ?? "");
    setEditPeran(u.peran);
    setEditStatusAktif(u.statusAktif);
    setEditWaConsent(u.waConsent);
    setEditError(null);
  }

  async function handleSaveEditUser(e: React.FormEvent) {
    e.preventDefault();
    if (!editingUser) return;
    setEditError(null);
    setEditSubmitting(true);
    try {
      const res = await fetch(`/api/admin/users/${editingUser.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nama: editNama.trim(),
          kontak: editKontak.trim() || null,
          peran: editingUser.id === currentUserId ? undefined : editPeran,
          statusAktif: editingUser.id === currentUserId ? undefined : editStatusAktif,
          waConsent: editWaConsent,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setEditError(json.error || "Gagal memperbarui data akun.");
        return;
      }
      const updatedUsername = editingUser.username;
      setEditingUser(null);
      setSuccess(`Data akun ${updatedUsername} berhasil diperbarui.`);
      await refreshAll();
    } finally {
      setEditSubmitting(false);
    }
  }

  async function handleDeleteUser(u: UserRow) {
    if (
      !window.confirm(
        `Yakin ingin menghapus akun "${u.nama}" (${u.username})?\n\nAkun yang sudah memiliki riwayat transaksi (absensi, nilai, tabungan, pembayaran, jadwal, atau keagamaan) tidak dapat dihapus dan sebaiknya dinonaktifkan saja.`
      )
    ) {
      return;
    }
    setError(null);
    setSuccess(null);
    setDeletingId(u.id);
    try {
      const res = await fetch(`/api/admin/users/${u.id}`, { method: "DELETE" });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json.error || "Gagal menghapus akun pengguna.");
        return;
      }
      setSuccess(`Akun ${u.username} berhasil dihapus.`);
      await refreshAll();
    } finally {
      setDeletingId(null);
    }
  }

  async function handleImportUsers(e: React.FormEvent) {
    e.preventDefault();
    if (!importFile) {
      setImportError("Pilih berkas Excel (.xlsx) atau CSV (.csv) terlebih dahulu.");
      return;
    }
    setImportError(null);
    setError(null);
    setSuccess(null);
    setImporting(true);
    setImportReport(null);

    try {
      const formData = new FormData();
      formData.append("file", importFile);
      const res = await fetch("/api/admin/users/import", {
        method: "POST",
        body: formData,
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setImportError(json.error || "Gagal mengimpor berkas akun pengguna.");
        return;
      }
      setImportReport(json);
      const relasiInfo = json.relasiCount > 0 ? `, ${json.relasiCount} relasi wali-siswa ditautkan` : "";
      setSuccess(
        `Impor akun selesai: ${json.berhasilCount} akun berhasil dibuat${relasiInfo}, ${json.gagalCount} baris gagal.`
      );
      await refreshAll();
    } finally {
      setImporting(false);
    }
  }

  async function handleCreateRelasi(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    const res = await fetch("/api/relasi-wali", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        userId: relUserId,
        siswaId: relSiswaId,
        hubungan: relHubungan,
      }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(json.error || "Gagal menautkan wali ke siswa.");
      return;
    }
    setSuccess("Relasi wali-siswa berhasil disimpan.");
    await refreshAll();
  }

  async function handleDeleteRelasi(id: string) {
    setError(null);
    const res = await fetch(`/api/relasi-wali/${id}`, { method: "DELETE" });
    if (!res.ok) {
      setError("Gagal menghapus relasi.");
      return;
    }
    await refreshAll();
  }

  const parentUsers = users.filter((u) => u.peran === "ORANG_TUA");

  return (
    <div className="space-y-6">
      <div ref={feedbackRef} className="space-y-2">
        {error && <Alert variant="error">{error}</Alert>}
        {success && <Alert variant="success">{success}</Alert>}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <CardTitle>Buat Akun Pengguna Baru (FR-AUTH-04)</CardTitle>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setImportFile(null);
                setImportError(null);
                setImportReport(null);
                setOpenImportModal(true);
              }}
              className="h-8 text-xs text-emerald-700 border-emerald-300 hover:bg-emerald-50"
            >
              <Upload className="h-3.5 w-3.5 mr-1.5" />
              Impor Excel / CSV
            </Button>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onCreateUser)} className="space-y-3" noValidate>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label>Username *</Label>
                  <Input placeholder="Contoh: wali.ahmad" {...register("username")} />
                  {errors.username && (
                    <p className="text-xs text-red-600">{errors.username.message}</p>
                  )}
                </div>
                <div className="space-y-1">
                  <Label>Peran *</Label>
                  <SelectField {...register("peran")}>
                    {PERAN_VALUES.filter(
                      (p) => currentUserRole === "SUPER_ADMIN" || p !== "SUPER_ADMIN"
                    ).map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </SelectField>
                </div>
              </div>

              <div className="space-y-1">
                <Label>Nama Lengkap *</Label>
                <Input placeholder="Nama lengkap pengguna" {...register("nama")} />
                {errors.nama && <p className="text-xs text-red-600">{errors.nama.message}</p>}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label>No. WhatsApp / Kontak</Label>
                  <Input placeholder="081234567890" {...register("kontak")} />
                </div>
                <div className="space-y-1">
                  <Label>Kata Sandi Awal *</Label>
                  <Input type="password" placeholder="Min. 8 karakter" {...register("password")} />
                  {errors.password && (
                    <p className="text-xs text-red-600">{errors.password.message}</p>
                  )}
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs text-slate-700">
                <input type="checkbox" {...register("waConsent")} />
                Penerima telah menyetujui pengiriman notifikasi WhatsApp
              </label>

              <Button type="submit" size="sm" disabled={isSubmitting}>
                {isSubmitting ? "Menyimpan..." : "Buat Akun"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Tautkan Akun Orang Tua ke Siswa (FR-AUTH-03)</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={handleCreateRelasi} className="space-y-3">
              <div className="space-y-1">
                <Label>Akun Orang Tua</Label>
                <SelectField value={relUserId} onChange={(e) => setRelUserId(e.target.value)}>
                  <option value="">-- Pilih Akun Orang Tua --</option>
                  {parentUsers.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.nama} ({u.username})
                    </option>
                  ))}
                </SelectField>
              </div>
              <div className="space-y-1">
                <Label>Siswa</Label>
                <SiswaPicker
                  siswaList={siswaList}
                  value={relSiswaId}
                  onChange={setRelSiswaId}
                  allowClear
                  placeholder="-- Pilih Siswa --"
                />
              </div>
              <div className="space-y-1">
                <Label>Hubungan</Label>
                <SelectField value={relHubungan} onChange={(e) => setRelHubungan(e.target.value)}>
                  <option value="AYAH">AYAH</option>
                  <option value="IBU">IBU</option>
                  <option value="WALI">WALI</option>
                </SelectField>
              </div>
              <Button type="submit" size="sm">
                Simpan Relasi Wali-Siswa
              </Button>
            </form>

            <div className="border-t pt-3 space-y-2 max-h-48 overflow-auto">
              {relasiList.map((r) => (
                <div
                  key={r.id}
                  className="flex items-center justify-between rounded border border-slate-200 px-3 py-2 text-xs"
                >
                  <div>
                    <p className="font-semibold text-slate-800">
                      {r.user.nama} → {r.siswa.nama}
                    </p>
                    <p className="text-slate-500">
                      {r.hubungan} • Kelas {r.siswa.kelas?.nama ?? "-"}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-red-600"
                    onClick={() => handleDeleteRelasi(r.id)}
                  >
                    Putus
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Daftar Akun Pengguna ({users.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <th className="py-2 pr-4">Username</th>
                  <th className="py-2 pr-4">Nama</th>
                  <th className="py-2 pr-4">Peran</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="py-2.5 pr-4 font-mono text-xs">{u.username}</td>
                    <td className="py-2.5 pr-4">
                      <p className="font-medium text-slate-900">{u.nama}</p>
                      {u.kontak && (
                        <p className="text-xs text-slate-500">WA: {u.kontak}</p>
                      )}
                    </td>
                    <td className="py-2.5 pr-4">
                      <Badge variant="secondary">{u.peran}</Badge>
                    </td>
                    <td className="py-2.5 pr-4">
                      <Badge variant={u.statusAktif ? "success" : "danger"}>
                        {u.statusAktif ? "Aktif" : "Nonaktif"}
                      </Badge>
                    </td>
                    <td className="py-2.5 flex flex-wrap items-center gap-1.5">
                      {currentUserRole !== "SUPER_ADMIN" && u.peran === "SUPER_ADMIN" ? (
                        <span className="text-xs text-slate-400">Khusus Super Admin</span>
                      ) : (
                        <>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => startEditUser(u)}
                            className="h-7 px-2.5 text-xs text-blue-600 hover:bg-blue-50 hover:text-blue-700"
                            title="Edit Akun Pengguna"
                          >
                            <Pencil className="h-3.5 w-3.5 mr-1" />
                            Edit
                          </Button>
                          {u.id !== currentUserId && (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => toggleStatus(u)}
                              className="h-7 px-2.5 text-xs"
                            >
                              {u.statusAktif ? "Nonaktifkan" : "Aktifkan"}
                            </Button>
                          )}
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => handleResetPassword(u)}
                            className="h-7 px-2.5 text-xs"
                          >
                            Reset Sandi
                          </Button>
                          {u.id !== currentUserId && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              disabled={deletingId === u.id}
                              onClick={() => handleDeleteUser(u)}
                              className="h-7 px-2 text-xs text-red-600 hover:bg-red-50 hover:text-red-700"
                              title="Hapus Akun Pengguna"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          )}
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Modal Edit Akun Pengguna */}
      {editingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-lg bg-white p-6 shadow-xl animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
                <Pencil className="h-4 w-4 text-blue-600" />
                Edit Akun Pengguna
              </h3>
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                className="text-slate-400 hover:text-slate-600 rounded-md p-1 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {editError && (
              <div className="mt-3">
                <Alert variant="error">{editError}</Alert>
              </div>
            )}

            <form onSubmit={handleSaveEditUser} className="mt-4 space-y-3.5">
              <div className="space-y-1">
                <Label>Username</Label>
                <Input value={editingUser.username} disabled className="bg-slate-50 font-mono text-xs" />
              </div>

              <div className="space-y-1">
                <Label htmlFor="edit-user-nama">Nama Lengkap *</Label>
                <Input
                  id="edit-user-nama"
                  value={editNama}
                  onChange={(e) => setEditNama(e.target.value)}
                  required
                  minLength={2}
                  maxLength={120}
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label htmlFor="edit-user-kontak">No. WhatsApp / Kontak</Label>
                  <Input
                    id="edit-user-kontak"
                    value={editKontak}
                    onChange={(e) => setEditKontak(e.target.value)}
                    placeholder="081234567890"
                    maxLength={32}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="edit-user-peran">Peran *</Label>
                  <SelectField
                    id="edit-user-peran"
                    value={editPeran}
                    onChange={(e) => setEditPeran(e.target.value)}
                    disabled={editingUser.id === currentUserId}
                  >
                    {PERAN_VALUES.filter(
                      (p) => currentUserRole === "SUPER_ADMIN" || p !== "SUPER_ADMIN"
                    ).map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </SelectField>
                </div>
              </div>

              <div className="space-y-2 pt-1">
                <label className="flex items-center gap-2 text-xs text-slate-700">
                  <input
                    type="checkbox"
                    checked={editStatusAktif}
                    onChange={(e) => setEditStatusAktif(e.target.checked)}
                    disabled={editingUser.id === currentUserId}
                  />
                  Status akun aktif (dapat masuk ke sistem)
                </label>

                <label className="flex items-center gap-2 text-xs text-slate-700">
                  <input
                    type="checkbox"
                    checked={editWaConsent}
                    onChange={(e) => setEditWaConsent(e.target.checked)}
                  />
                  Penerima menyetujui pengiriman notifikasi WhatsApp
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setEditingUser(null)}
                  disabled={editSubmitting}
                >
                  Batal
                </Button>
                <Button type="submit" size="sm" disabled={editSubmitting}>
                  {editSubmitting ? "Menyimpan..." : "Simpan Perubahan"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Impor Akun Pengguna (Excel / CSV) */}
      {openImportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto">
          <div className="w-full max-w-lg rounded-lg bg-white p-6 shadow-xl animate-in fade-in zoom-in-95 duration-150 my-8">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
                <FileSpreadsheet className="h-5 w-5 text-emerald-600" />
                Impor Akun Pengguna Baru
              </h3>
              <button
                type="button"
                onClick={() => setOpenImportModal(false)}
                className="text-slate-400 hover:text-slate-600 rounded-md p-1 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              {importError && <Alert variant="error">{importError}</Alert>}

              <div className="rounded-md bg-emerald-50 p-3 text-xs text-emerald-900 border border-emerald-200 space-y-2">
                <p className="font-semibold">1. Unduh Template Resmi:</p>
                <p className="text-[11px] text-emerald-800">
                  Role default adalah <strong>ORANG_TUA</strong>. Template Excel sudah dilengkapi lembar{" "}
                  <strong>Panduan Pengisian</strong>.
                </p>
                <div className="flex flex-wrap gap-2 pt-0.5">
                  <a
                    href="/api/admin/users/template?format=xlsx"
                    download="template-impor-akun.xlsx"
                    className="inline-flex h-8 items-center gap-1.5 rounded-md bg-emerald-700 px-3 text-xs font-medium text-white shadow-sm hover:bg-emerald-800 transition"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download Template Excel (.xlsx)
                  </a>
                  <a
                    href="/api/admin/users/template?format=csv"
                    download="template-impor-akun.csv"
                    className="inline-flex h-8 items-center gap-1.5 rounded-md border border-emerald-300 bg-white px-3 text-xs font-medium text-emerald-800 hover:bg-emerald-100 transition"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download Template CSV
                  </a>
                </div>
              </div>

              <div className="rounded-md bg-blue-50 p-3 text-xs text-blue-900 leading-relaxed border border-blue-200 space-y-1.5">
                <p className="font-semibold">2. Petunjuk Pengisian Singkat:</p>
                <ul className="list-disc pl-4 space-y-0.5 text-[11px]">
                  <li>
                    <strong>Kolom Wajib:</strong>{" "}
                    <code className="bg-white px-1 rounded">Username</code> (unik, min. 3 karakter),{" "}
                    <code className="bg-white px-1 rounded">Nama Lengkap</code>.
                  </li>
                  <li>
                    <strong>Kolom Opsional (Otomatis Default):</strong>{" "}
                    <code className="bg-white px-1 rounded">No. WhatsApp</code>,{" "}
                    <code className="bg-white px-1 rounded">Peran</code> (kosong ={" "}
                    <strong>ORANG_TUA</strong>),{" "}
                    <code className="bg-white px-1 rounded">Kata Sandi</code> (kosong ={" "}
                    <strong>Password123!</strong>),{" "}
                    <code className="bg-white px-1 rounded">Persetujuan WA</code> (Ya/Tidak, default Tidak).
                  </li>
                  <li>
                    <strong>Penautan Siswa Otomatis (Opsional):</strong> Isi{" "}
                    <code className="bg-white px-1 rounded">NIS Siswa</code> &amp;{" "}
                    <code className="bg-white px-1 rounded">Hubungan</code> (AYAH/IBU/WALI) pada baris{" "}
                    <strong>ORANG_TUA</strong> untuk langsung menautkan wali ke siswa.
                  </li>
                </ul>
              </div>

              <form onSubmit={handleImportUsers} className="space-y-3">
                <div className="space-y-1">
                  <Label htmlFor="import-users-file">Pilih Berkas (.xlsx / .csv)</Label>
                  <Input
                    id="import-users-file"
                    type="file"
                    accept=".csv,.xlsx,.xls"
                    onChange={(e) => {
                      setImportError(null);
                      setImportFile(e.target.files?.[0] ?? null);
                    }}
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setOpenImportModal(false)}
                    disabled={importing}
                  >
                    Tutup
                  </Button>
                  <Button
                    type="submit"
                    size="sm"
                    disabled={importing || !importFile}
                    className="bg-emerald-600 hover:bg-emerald-700"
                  >
                    {importing ? "Memproses Impor..." : "Unggah & Impor Akun"}
                  </Button>
                </div>
              </form>

              {importReport && (
                <div className="space-y-2 border-t pt-3">
                  <div className="flex flex-wrap gap-2 text-xs">
                    <Badge variant="success">Akun Dibuat: {importReport.berhasilCount}</Badge>
                    {importReport.relasiCount > 0 && (
                      <Badge variant="secondary">Relasi Tertaut: {importReport.relasiCount}</Badge>
                    )}
                    <Badge variant={importReport.gagalCount > 0 ? "danger" : "secondary"}>
                      Gagal: {importReport.gagalCount}
                    </Badge>
                  </div>
                  {importReport.barisGagal.length > 0 && (
                    <div className="max-h-48 overflow-auto rounded border border-red-200 bg-red-50 p-2 text-xs text-red-800 space-y-1">
                      <p className="font-semibold">Rincian Baris Gagal:</p>
                      {importReport.barisGagal.map((g, idx) => (
                        <p key={idx} className="text-[11px]">
                          <strong>Baris {g.baris}</strong> ({g.username || "-"} / {g.nama || "-"}):{" "}
                          {g.alasan}
                        </p>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
