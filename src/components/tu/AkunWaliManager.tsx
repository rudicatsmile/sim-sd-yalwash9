"use client";

import React, { useState } from "react";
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
}

interface RelasiRow {
  id: string;
  hubungan: string;
  user: { id: string; username: string; nama: string };
  siswa: { id: string; nis: string; nama: string; kelas: { nama: string } | null };
}

export function AkunWaliManager({
  initialUsers,
  initialRelasi,
  siswaList,
  currentUserRole,
}: {
  initialUsers: UserRow[];
  initialRelasi: RelasiRow[];
  siswaList: SiswaOption[];
  currentUserRole: string;
}) {
  const [users, setUsers] = useState(initialUsers);
  const [relasiList, setRelasiList] = useState(initialRelasi);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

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
      {error && <Alert variant="error">{error}</Alert>}
      {success && <Alert variant="success">{success}</Alert>}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Buat Akun Pengguna Baru (FR-AUTH-04)</CardTitle>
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
                <SelectField value={relSiswaId} onChange={(e) => setRelSiswaId(e.target.value)}>
                  <option value="">-- Pilih Siswa --</option>
                  {siswaList.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.nama} (NIS: {s.nis})
                    </option>
                  ))}
                </SelectField>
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
                    <td className="py-2.5 pr-4 font-medium">{u.nama}</td>
                    <td className="py-2.5 pr-4">
                      <Badge variant="secondary">{u.peran}</Badge>
                    </td>
                    <td className="py-2.5 pr-4">
                      <Badge variant={u.statusAktif ? "success" : "danger"}>
                        {u.statusAktif ? "Aktif" : "Nonaktif"}
                      </Badge>
                    </td>
                    <td className="py-2.5 flex flex-wrap gap-2">
                      {currentUserRole !== "SUPER_ADMIN" && u.peran === "SUPER_ADMIN" ? (
                        <span className="text-xs text-slate-400">Khusus Super Admin</span>
                      ) : (
                        <>
                          <Button variant="outline" size="sm" onClick={() => toggleStatus(u)}>
                            {u.statusAktif ? "Nonaktifkan" : "Aktifkan"}
                          </Button>
                          <Button variant="ghost" size="sm" onClick={() => handleResetPassword(u)}>
                            Reset Sandi
                          </Button>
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
    </div>
  );
}
