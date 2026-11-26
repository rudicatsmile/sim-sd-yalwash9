"use client";

import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { siswaSchema } from "@/lib/validators/fase1";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SelectField } from "@/components/ui/select-field";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";

type SiswaFormValues = z.infer<typeof siswaSchema>;

interface KelasOption {
  id: string;
  nama: string;
  jenjang: string;
}

interface SiswaRow {
  id: string;
  nis: string;
  nisn: string;
  nama: string;
  jenisKelamin: "L" | "P";
  tempatLahir: string;
  tanggalLahir: string;
  alamat: string;
  namaAyah: string;
  namaIbu: string;
  kelasId: string | null;
  kelas: { id: string; nama: string; jenjang: string } | null;
}

interface ImportReport {
  totalBaris: number;
  berhasilCount: number;
  gagalCount: number;
  barisGagal: Array<{ baris: number; nis: string; nama: string; alasan: string }>;
}

export function SiswaManager({
  initialSiswa,
  kelasList,
  readOnly = false,
}: {
  initialSiswa: SiswaRow[];
  kelasList: KelasOption[];
  readOnly?: boolean;
}) {
  const [siswaList, setSiswaList] = useState<SiswaRow[]>(initialSiswa);
  const [search, setSearch] = useState("");
  const [serverError, setServerError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importing, setImporting] = useState(false);
  const [importReport, setImportReport] = useState<ImportReport | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<SiswaFormValues>({
    resolver: zodResolver(siswaSchema),
    mode: "onChange",
    defaultValues: {
      jenisKelamin: "L",
      kelasId: "",
    },
  });

  async function refreshSiswa() {
    const res = await fetch("/api/siswa");
    const json = await res.json();
    if (res.ok && Array.isArray(json.data)) {
      setSiswaList(json.data);
    }
  }

  async function onCreateSiswa(values: SiswaFormValues) {
    setServerError(null);
    setSuccessMsg(null);
    const res = await fetch("/api/siswa", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...values,
        kelasId: values.kelasId || null,
      }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setServerError(json.error || "Gagal menyimpan data siswa.");
      return;
    }
    setSuccessMsg(`Siswa ${json.data.nama} berhasil ditambahkan.`);
    reset({ jenisKelamin: "L", kelasId: "" });
    await refreshSiswa();
  }

  async function handleImport(e: React.FormEvent) {
    e.preventDefault();
    if (!importFile) {
      setServerError("Pilih berkas CSV atau Excel (.xlsx) terlebih dahulu.");
      return;
    }
    setServerError(null);
    setSuccessMsg(null);
    setImporting(true);
    setImportReport(null);

    try {
      const formData = new FormData();
      formData.append("file", importFile);
      const res = await fetch("/api/siswa/import", {
        method: "POST",
        body: formData,
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setServerError(json.error || "Gagal mengimpor berkas siswa.");
        return;
      }
      setImportReport(json);
      setSuccessMsg(
        `Impor selesai: ${json.berhasilCount} berhasil disimpan, ${json.gagalCount} baris gagal.`
      );
      await refreshSiswa();
    } finally {
      setImporting(false);
    }
  }

  const filtered = siswaList.filter((s) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      s.nama.toLowerCase().includes(q) ||
      s.nis.toLowerCase().includes(q) ||
      s.nisn.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      {readOnly && (
        <Alert variant="info">
          Mode Pantau Super Admin (Baca-Saja): menampilkan data master siswa tanpa aksi tambah/impor.
        </Alert>
      )}
      {serverError && <Alert variant="error">{serverError}</Alert>}
      {successMsg && <Alert variant="success">{successMsg}</Alert>}

      {!readOnly && (
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Tambah Data Siswa Baru (FR-TU-01)</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onCreateSiswa)} className="grid grid-cols-1 gap-4 sm:grid-cols-2" noValidate>
              <div className="space-y-1">
                <Label htmlFor="nis">NIS *</Label>
                <Input id="nis" placeholder="Contoh: 2026001" {...register("nis")} />
                {errors.nis && <p className="text-xs text-red-600">{errors.nis.message}</p>}
              </div>

              <div className="space-y-1">
                <Label htmlFor="nisn">NISN *</Label>
                <Input id="nisn" placeholder="Contoh: 0091234567" {...register("nisn")} />
                {errors.nisn && <p className="text-xs text-red-600">{errors.nisn.message}</p>}
              </div>

              <div className="space-y-1 sm:col-span-2">
                <Label htmlFor="nama">Nama Lengkap *</Label>
                <Input id="nama" placeholder="Nama lengkap siswa" {...register("nama")} />
                {errors.nama && <p className="text-xs text-red-600">{errors.nama.message}</p>}
              </div>

              <div className="space-y-1">
                <Label htmlFor="jenisKelamin">Jenis Kelamin *</Label>
                <SelectField id="jenisKelamin" {...register("jenisKelamin")}>
                  <option value="L">Laki-laki (L)</option>
                  <option value="P">Perempuan (P)</option>
                </SelectField>
                {errors.jenisKelamin && (
                  <p className="text-xs text-red-600">{errors.jenisKelamin.message}</p>
                )}
              </div>

              <div className="space-y-1">
                <Label htmlFor="kelasId">Kelas</Label>
                <SelectField id="kelasId" {...register("kelasId")}>
                  <option value="">-- Pilih Kelas --</option>
                  {kelasList.map((k) => (
                    <option key={k.id} value={k.id}>
                      {k.nama} (Jenjang {k.jenjang})
                    </option>
                  ))}
                </SelectField>
              </div>

              <div className="space-y-1">
                <Label htmlFor="tempatLahir">Tempat Lahir *</Label>
                <Input id="tempatLahir" placeholder="Kota/Kabupaten" {...register("tempatLahir")} />
                {errors.tempatLahir && (
                  <p className="text-xs text-red-600">{errors.tempatLahir.message}</p>
                )}
              </div>

              <div className="space-y-1">
                <Label htmlFor="tanggalLahir">Tanggal Lahir *</Label>
                <Input id="tanggalLahir" type="date" {...register("tanggalLahir")} />
                {errors.tanggalLahir && (
                  <p className="text-xs text-red-600">{errors.tanggalLahir.message}</p>
                )}
              </div>

              <div className="space-y-1">
                <Label htmlFor="namaAyah">Nama Ayah *</Label>
                <Input id="namaAyah" {...register("namaAyah")} />
                {errors.namaAyah && (
                  <p className="text-xs text-red-600">{errors.namaAyah.message}</p>
                )}
              </div>

              <div className="space-y-1">
                <Label htmlFor="namaIbu">Nama Ibu *</Label>
                <Input id="namaIbu" {...register("namaIbu")} />
                {errors.namaIbu && (
                  <p className="text-xs text-red-600">{errors.namaIbu.message}</p>
                )}
              </div>

              <div className="space-y-1 sm:col-span-2">
                <Label htmlFor="alamat">Alamat Lengkap *</Label>
                <Input id="alamat" {...register("alamat")} />
                {errors.alamat && <p className="text-xs text-red-600">{errors.alamat.message}</p>}
              </div>

              <div className="sm:col-span-2 flex justify-end">
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? "Menyimpan..." : "Simpan Siswa"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Impor Data CSV / Excel (FR-TU-05)</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-xs text-slate-600 leading-relaxed">
              Kolom wajib pada baris header:{" "}
              <code className="bg-slate-100 px-1 rounded">
                nis, nisn, nama, jenis_kelamin, tempat_lahir, tanggal_lahir, alamat, nama_ayah, nama_ibu, kelas
              </code>
              . Format tanggal: YYYY-MM-DD.
            </p>
            <form onSubmit={handleImport} className="space-y-3">
              <Input
                type="file"
                accept=".csv,.xlsx"
                onChange={(e) => setImportFile(e.target.files?.[0] ?? null)}
              />
              <Button type="submit" className="w-full" variant="outline" disabled={importing}>
                {importing ? "Memproses Impor..." : "Unggah & Impor Siswa"}
              </Button>
            </form>

            {importReport && (
              <div className="space-y-2 border-t pt-3">
                <div className="flex flex-wrap gap-2 text-xs">
                  <Badge variant="success">Berhasil: {importReport.berhasilCount}</Badge>
                  <Badge variant={importReport.gagalCount > 0 ? "danger" : "secondary"}>
                    Gagal: {importReport.gagalCount}
                  </Badge>
                </div>
                {importReport.barisGagal.length > 0 && (
                  <div className="max-h-48 overflow-auto rounded border border-red-200 bg-red-50 p-2 text-xs text-red-800 space-y-1">
                    {importReport.barisGagal.map((g, idx) => (
                      <p key={idx}>
                        <strong>Baris {g.baris}</strong> ({g.nis || "-"} / {g.nama || "-"}): {g.alasan}
                      </p>
                    ))}
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
      )}

      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle>Daftar Master Siswa ({filtered.length})</CardTitle>
          <Input
            className="sm:max-w-xs"
            placeholder="Cari nama, NIS, atau NISN..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <th className="py-2 pr-4">NIS</th>
                  <th className="py-2 pr-4">NISN</th>
                  <th className="py-2 pr-4">Nama</th>
                  <th className="py-2 pr-4">L/P</th>
                  <th className="py-2 pr-4">Kelas</th>
                  <th className="py-2 pr-4">Orang Tua (Ayah/Ibu)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-6 text-center text-slate-500">
                      Belum ada data siswa.
                    </td>
                  </tr>
                ) : (
                  filtered.map((s) => (
                    <tr key={s.id} className="hover:bg-slate-50">
                      <td className="py-2.5 pr-4 font-mono text-xs">{s.nis}</td>
                      <td className="py-2.5 pr-4 font-mono text-xs">{s.nisn}</td>
                      <td className="py-2.5 pr-4 font-medium text-slate-900">{s.nama}</td>
                      <td className="py-2.5 pr-4">{s.jenisKelamin}</td>
                      <td className="py-2.5 pr-4">
                        {s.kelas ? (
                          <Badge variant="secondary">{s.kelas.nama}</Badge>
                        ) : (
                          <span className="text-xs text-slate-400">Belum masuk kelas</span>
                        )}
                      </td>
                      <td className="py-2.5 pr-4 text-xs text-slate-600">
                        {s.namaAyah} / {s.namaIbu}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
