"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import {
  Plus,
  Upload,
  Download,
  Pencil,
  Trash2,
  X,
  Search,
  Users,
  GraduationCap,
  FileSpreadsheet,
} from "lucide-react";
import { siswaSchema } from "@/lib/validators/fase1";
import { toggleSelectFilteredIds } from "@/lib/validators/siswa-bulk";
import {
  buildEditKelasOptions,
  formatKelasOptionLabel,
  formatKelasShortLabel,
  type KelasOptionItem,
} from "@/lib/config/kelas-label";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SelectField } from "@/components/ui/select-field";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";

type SiswaFormValues = z.infer<typeof siswaSchema>;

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
  kelasList: KelasOptionItem[];
  readOnly?: boolean;
}) {
  const [siswaList, setSiswaList] = useState<SiswaRow[]>(initialSiswa);
  const [kelasOptions, setKelasOptions] = useState<KelasOptionItem[]>(kelasList);
  const [search, setSearch] = useState("");
  const [filterKelas, setFilterKelas] = useState("ALL");
  const [serverError, setServerError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Bulk Selection & Action States
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkTargetKelasId, setBulkTargetKelasId] = useState("");
  const [bulkProcessing, setBulkProcessing] = useState(false);
  const selectAllCheckboxRef = useRef<HTMLInputElement>(null);

  // Modal States
  const [openCreateModal, setOpenCreateModal] = useState(false);
  const [openEditModal, setOpenEditModal] = useState(false);
  const [editSiswaId, setEditSiswaId] = useState<string | null>(null);
  const [editCurrentKelas, setEditCurrentKelas] = useState<{
    id: string;
    nama: string;
    jenjang: string;
  } | null>(null);
  const [openImportModal, setOpenImportModal] = useState(false);

  useEffect(() => {
    setKelasOptions(kelasList);
  }, [kelasList]);

  useEffect(() => {
    const validIds = new Set(siswaList.map((s) => s.id));
    setSelectedIds((prev) => {
      const next = prev.filter((id) => validIds.has(id));
      return next.length === prev.length ? prev : next;
    });
  }, [siswaList]);

  // Import State
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importing, setImporting] = useState(false);
  const [importReport, setImportReport] = useState<ImportReport | null>(null);

  // Create Form Hook
  const {
    register: registerCreate,
    handleSubmit: handleSubmitCreate,
    reset: resetCreate,
    formState: { errors: createErrors, isSubmitting: isSubmittingCreate },
  } = useForm<SiswaFormValues>({
    resolver: zodResolver(siswaSchema),
    mode: "onChange",
    defaultValues: {
      jenisKelamin: "L",
      kelasId: "",
    },
  });

  // Edit Form Hook
  const {
    register: registerEdit,
    handleSubmit: handleSubmitEdit,
    reset: resetEdit,
    formState: { errors: editErrors, isSubmitting: isSubmittingEdit },
  } = useForm<SiswaFormValues>({
    resolver: zodResolver(siswaSchema),
    mode: "onChange",
  });

  async function refreshKelasOptions() {
    const res = await fetch("/api/kelas?activeJenjangOnly=true&activeTahunOnly=true&sync=true");
    const json = await res.json().catch(() => ({}));
    if (res.ok && Array.isArray(json.data)) {
      setKelasOptions(json.data);
    }
  }

  async function refreshSiswa() {
    const [resSiswa] = await Promise.all([fetch("/api/siswa"), refreshKelasOptions()]);
    const json = await resSiswa.json().catch(() => ({}));
    if (resSiswa.ok && Array.isArray(json.data)) {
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
    setSuccessMsg(`Siswa "${json.data.nama}" berhasil ditambahkan.`);
    resetCreate({ jenisKelamin: "L", kelasId: "" });
    setOpenCreateModal(false);
    await refreshSiswa();
  }

  function startEditSiswa(s: SiswaRow) {
    setEditSiswaId(s.id);
    setEditCurrentKelas(s.kelas);
    resetEdit({
      nis: s.nis,
      nisn: s.nisn,
      nama: s.nama,
      jenisKelamin: s.jenisKelamin,
      tempatLahir: s.tempatLahir,
      tanggalLahir: s.tanggalLahir.slice(0, 10),
      alamat: s.alamat,
      namaAyah: s.namaAyah,
      namaIbu: s.namaIbu,
      kelasId: s.kelasId ?? "",
    });
    setServerError(null);
    setOpenEditModal(true);
    void refreshKelasOptions();
  }

  async function onUpdateSiswa(values: SiswaFormValues) {
    if (!editSiswaId) return;
    setServerError(null);
    setSuccessMsg(null);
    const res = await fetch(`/api/siswa/${editSiswaId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...values,
        kelasId: values.kelasId || null,
      }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setServerError(json.error || "Gagal memperbarui data siswa.");
      return;
    }
    setSuccessMsg(`Data siswa "${json.data.nama}" berhasil diperbarui.`);
    setOpenEditModal(false);
    await refreshSiswa();
  }

  async function onDeleteSiswa(id: string, nama: string) {
    if (
      !window.confirm(
        `Yakin ingin menghapus data siswa "${nama}"?\n\nPerhatian: Siswa yang sudah memiliki riwayat nilai, absensi, atau keuangan tidak dapat dihapus demi integritas data sekolah.`
      )
    ) {
      return;
    }
    setServerError(null);
    setSuccessMsg(null);
    const res = await fetch(`/api/siswa/${id}`, { method: "DELETE" });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setServerError(json.error || "Gagal menghapus data siswa.");
      return;
    }
    setSuccessMsg(`Siswa "${nama}" berhasil dihapus.`);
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

  const editKelasOptions = useMemo(
    () => buildEditKelasOptions(kelasOptions, editCurrentKelas),
    [kelasOptions, editCurrentKelas]
  );

  const filterKelasOptions = useMemo(() => {
    const map = new Map<string, KelasOptionItem>();
    for (const k of kelasOptions) {
      map.set(k.id, k);
    }
    for (const s of siswaList) {
      if (s.kelas && !map.has(s.kelas.id)) {
        map.set(s.kelas.id, {
          id: s.kelas.id,
          nama: s.kelas.nama,
          jenjang: s.kelas.jenjang,
          isLegacyInactive: true,
        });
      }
    }
    return Array.from(map.values());
  }, [kelasOptions, siswaList]);

  const filtered = siswaList.filter((s) => {
    const matchKelas =
      filterKelas === "ALL"
        ? true
        : filterKelas === "NONE"
        ? !s.kelasId
        : s.kelasId === filterKelas;

    const q = search.trim().toLowerCase();
    if (!q) return matchKelas;

    const matchQuery =
      s.nama.toLowerCase().includes(q) ||
      s.nis.toLowerCase().includes(q) ||
      s.nisn.toLowerCase().includes(q);

    return matchKelas && matchQuery;
  });

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const visibleIds = useMemo(() => filtered.map((s) => s.id), [filtered]);
  const allVisibleSelected =
    visibleIds.length > 0 && visibleIds.every((id) => selectedSet.has(id));
  const someVisibleSelected =
    visibleIds.some((id) => selectedSet.has(id)) && !allVisibleSelected;

  useEffect(() => {
    if (selectAllCheckboxRef.current) {
      selectAllCheckboxRef.current.indeterminate = someVisibleSelected;
    }
  }, [someVisibleSelected]);

  function toggleRowSelection(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  function handleToggleSelectAll(checked: boolean) {
    setSelectedIds((prev) => toggleSelectFilteredIds(prev, visibleIds, checked));
  }

  async function handleBulkSetKelas() {
    if (selectedIds.length === 0) return;
    if (!bulkTargetKelasId) {
      setServerError("Pilih kelas tujuan atau opsi Kosongkan Kelas terlebih dahulu.");
      return;
    }

    const targetKelasId = bulkTargetKelasId === "__NONE__" ? null : bulkTargetKelasId;
    setServerError(null);
    setSuccessMsg(null);
    setBulkProcessing(true);
    try {
      const res = await fetch("/api/siswa/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "SET_KELAS",
          siswaIds: selectedIds,
          kelasId: targetKelasId,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setServerError(json.error || "Gagal memindahkan kelas siswa terpilih.");
        return;
      }
      const targetLabel = json.kelasNama
        ? formatKelasShortLabel(json.kelasNama)
        : "Belum Ada Kelas";
      setSuccessMsg(`${json.updatedCount ?? selectedIds.length} siswa berhasil dipindahkan ke ${targetLabel}.`);
      setSelectedIds([]);
      setBulkTargetKelasId("");
      await refreshSiswa();
    } finally {
      setBulkProcessing(false);
    }
  }

  async function handleBulkDelete() {
    if (selectedIds.length === 0) return;
    if (
      !window.confirm(
        `Yakin ingin menghapus ${selectedIds.length} siswa yang dipilih?\n\nSiswa yang sudah memiliki riwayat nilai, absensi, tabungan, atau pembayaran akan otomatis dilewati demi menjaga integritas data sekolah.`
      )
    ) {
      return;
    }

    setServerError(null);
    setSuccessMsg(null);
    setBulkProcessing(true);
    try {
      const res = await fetch("/api/siswa/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "DELETE",
          siswaIds: selectedIds,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setServerError(json.error || "Gagal menghapus data siswa terpilih.");
        return;
      }

      const deletedCount = Number(json.deletedCount ?? 0);
      const skippedCount = Number(json.skippedCount ?? 0);
      const skippedNames = Array.isArray(json.skipped)
        ? json.skipped
            .slice(0, 5)
            .map((x: { nama: string; alasan: string }) => `${x.nama} (${x.alasan})`)
            .join(", ")
        : "";
      const skippedSuffix =
        skippedCount > 5 ? `, dan ${skippedCount - 5} lainnya` : "";

      if (deletedCount > 0 && skippedCount === 0) {
        setSuccessMsg(`${deletedCount} siswa berhasil dihapus.`);
      } else if (deletedCount > 0 && skippedCount > 0) {
        setSuccessMsg(
          `${deletedCount} siswa berhasil dihapus. ${skippedCount} siswa dilewati karena masih memiliki riwayat: ${skippedNames}${skippedSuffix}.`
        );
      } else if (skippedCount > 0) {
        setServerError(
          `Tidak ada siswa yang dihapus. ${skippedCount} siswa dilewati karena masih memiliki riwayat: ${skippedNames}${skippedSuffix}.`
        );
      }

      setSelectedIds([]);
      await refreshSiswa();
    } finally {
      setBulkProcessing(false);
    }
  }

  return (
    <div className="space-y-6">
      {readOnly && (
        <Alert variant="info">
          Mode Pantau Super Admin (Baca-Saja): menampilkan data master siswa tanpa opsi ubah, tambah, atau hapus.
        </Alert>
      )}
      {serverError && <Alert variant="error">{serverError}</Alert>}
      {successMsg && <Alert variant="success">{successMsg}</Alert>}

      {/* Card Utama: Daftar Master Siswa */}
      <Card className="border-slate-200 shadow-sm">
        <CardHeader className="flex flex-col gap-4 border-b border-slate-100 bg-slate-50/50 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-blue-600" />
            <div>
              <CardTitle className="text-base font-semibold text-slate-900">
                Daftar Master Siswa ({filtered.length} dari {siswaList.length})
              </CardTitle>
              <p className="text-xs text-slate-500 mt-0.5">
                Kelola data profil siswa, nomor induk, penempatan kelas, dan data orang tua.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[200px] flex-1 sm:w-60">
              <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
              <Input
                className="h-8 pl-8 text-xs"
                placeholder="Cari nama, NIS, atau NISN..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <SelectField
              value={filterKelas}
              onChange={(e) => setFilterKelas(e.target.value)}
              className="h-8 text-xs w-40"
            >
              <option value="ALL">Semua Kelas</option>
              <option value="NONE">Belum Masuk Kelas</option>
              {filterKelasOptions.map((k) => (
                <option key={k.id} value={k.id}>
                  {k.isLegacyInactive
                    ? `${formatKelasShortLabel(k.nama)} (Jenjang Nonaktif)`
                    : formatKelasShortLabel(k.nama)}
                </option>
              ))}
            </SelectField>

            {!readOnly && (
              <>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setImportReport(null);
                    setImportFile(null);
                    setOpenImportModal(true);
                  }}
                  className="h-8 text-xs text-slate-700 hover:bg-slate-100"
                >
                  <Upload className="h-3.5 w-3.5 mr-1 text-slate-500" />
                  Impor Berkas
                </Button>

                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    resetCreate({ jenisKelamin: "L", kelasId: "" });
                    setOpenCreateModal(true);
                    void refreshKelasOptions();
                  }}
                  className="h-8 text-xs bg-blue-600 hover:bg-blue-700 shadow-sm"
                >
                  <Plus className="h-3.5 w-3.5 mr-1" />
                  Tambah Siswa
                </Button>
              </>
            )}
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {!readOnly && selectedIds.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-blue-200 bg-blue-50/90 px-4 py-2.5 text-xs">
              <div className="flex items-center gap-2">
                <Badge variant="default" className="bg-blue-600 text-white">
                  {selectedIds.length} siswa dipilih
                </Badge>
                <button
                  type="button"
                  onClick={() => setSelectedIds([])}
                  disabled={bulkProcessing}
                  className="text-slate-600 underline hover:text-slate-900"
                >
                  Batal Pilih
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <SelectField
                  aria-label="Target Kelas Massal"
                  value={bulkTargetKelasId}
                  onChange={(e) => setBulkTargetKelasId(e.target.value)}
                  disabled={bulkProcessing}
                  className="h-8 w-52 bg-white text-xs"
                >
                  <option value="">-- Pilih Target Kelas --</option>
                  <option value="__NONE__">Kosongkan Kelas (Belum Ada Kelas)</option>
                  {kelasOptions.map((k) => (
                    <option key={k.id} value={k.id}>
                      {formatKelasOptionLabel(k)}
                    </option>
                  ))}
                </SelectField>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={bulkProcessing || !bulkTargetKelasId}
                  onClick={handleBulkSetKelas}
                  className="h-8 bg-white text-xs text-blue-700 border-blue-300 hover:bg-blue-100"
                >
                  {bulkProcessing ? "Memproses..." : "Pindahkan Kelas"}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  disabled={bulkProcessing}
                  onClick={handleBulkDelete}
                  className="h-8 bg-red-600 text-xs text-white hover:bg-red-700"
                >
                  <Trash2 className="h-3.5 w-3.5 mr-1" />
                  Hapus Terpilih ({selectedIds.length})
                </Button>
              </div>
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500 bg-slate-50/60">
                  {!readOnly && (
                    <th className="py-2.5 pl-4 pr-2 w-10">
                      <input
                        ref={selectAllCheckboxRef}
                        type="checkbox"
                        aria-label="Pilih semua siswa tampil"
                        checked={allVisibleSelected}
                        onChange={(e) => handleToggleSelectAll(e.target.checked)}
                        className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                      />
                    </th>
                  )}
                  <th className="py-2.5 px-4 font-semibold">NIS</th>
                  <th className="py-2.5 px-4 font-semibold">NISN</th>
                  <th className="py-2.5 px-4 font-semibold">Nama Siswa</th>
                  <th className="py-2.5 px-4 font-semibold text-center">L/P</th>
                  <th className="py-2.5 px-4 font-semibold">Kelas</th>
                  <th className="py-2.5 px-4 font-semibold">Orang Tua (Ayah / Ibu)</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={!readOnly ? 8 : 7} className="py-8 text-center text-slate-500 text-sm">
                      Tidak ditemukan data siswa yang sesuai.
                    </td>
                  </tr>
                ) : (
                  filtered.map((s) => (
                    <tr
                      key={s.id}
                      className={`transition-colors ${
                        selectedSet.has(s.id) ? "bg-blue-50/40" : "hover:bg-slate-50/80"
                      }`}
                    >
                      {!readOnly && (
                        <td className="py-2.5 pl-4 pr-2">
                          <input
                            type="checkbox"
                            aria-label={`Pilih siswa ${s.nama}`}
                            checked={selectedSet.has(s.id)}
                            onChange={() => toggleRowSelection(s.id)}
                            className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                          />
                        </td>
                      )}
                      <td className="py-2.5 px-4 font-mono text-xs text-slate-700">{s.nis}</td>
                      <td className="py-2.5 px-4 font-mono text-xs text-slate-700">{s.nisn}</td>
                      <td className="py-2.5 px-4 font-medium text-slate-900">{s.nama}</td>
                      <td className="py-2.5 px-4 text-center">
                        <span
                          className={`inline-block px-1.5 py-0.5 rounded text-[11px] font-semibold ${
                            s.jenisKelamin === "L"
                              ? "bg-blue-50 text-blue-700 border border-blue-200"
                              : "bg-pink-50 text-pink-700 border border-pink-200"
                          }`}
                        >
                          {s.jenisKelamin}
                        </span>
                      </td>
                      <td className="py-2.5 px-4">
                        {s.kelas ? (
                          <Badge variant="secondary" className="text-xs">
                            {formatKelasShortLabel(s.kelas.nama)}
                          </Badge>
                        ) : (
                          <span className="text-xs text-amber-600 bg-amber-50 border border-amber-200 rounded px-1.5 py-0.5">
                            Belum Ada Kelas
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-4 text-xs text-slate-600">
                        <span className="font-medium text-slate-800">{s.namaAyah}</span>
                        <span className="text-slate-400"> / </span>
                        <span>{s.namaIbu}</span>
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        {!readOnly ? (
                          <div className="flex items-center justify-end gap-1.5">
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-7 px-2.5 text-xs text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                              onClick={() => startEditSiswa(s)}
                              title="Edit Data Siswa"
                            >
                              <Pencil className="h-3.5 w-3.5 mr-1" />
                              Edit
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-7 px-2 text-xs text-red-600 hover:text-red-700 hover:bg-red-50"
                              onClick={() => onDeleteSiswa(s.id, s.nama)}
                              title="Hapus Siswa"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">Baca-saja</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* POPUP MODAL: TAMBAH SISWA BARU */}
      {openCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto">
          <div className="w-full max-w-3xl rounded-lg bg-white p-6 shadow-xl animate-in fade-in zoom-in-95 duration-150 my-8">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
                <GraduationCap className="h-5 w-5 text-blue-600" />
                Tambah Data Siswa Baru (FR-TU-01)
              </h3>
              <button
                type="button"
                onClick={() => setOpenCreateModal(false)}
                className="text-slate-400 hover:text-slate-600 rounded-md p-1 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitCreate(onCreateSiswa)} className="mt-4 space-y-4" noValidate>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Kolom Kiri: Data Pribadi & Akademik */}
                <div className="space-y-3">
                  <h4 className="text-xs font-semibold uppercase text-slate-500 tracking-wider border-b pb-1">
                    Data Pribadi & Akademik
                  </h4>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label htmlFor="create-nis">NIS *</Label>
                      <Input id="create-nis" placeholder="2026001" {...registerCreate("nis")} />
                      {createErrors.nis && <p className="text-xs text-red-600">{createErrors.nis.message}</p>}
                    </div>

                    <div className="space-y-1">
                      <Label htmlFor="create-nisn">NISN *</Label>
                      <Input id="create-nisn" placeholder="0091234567" {...registerCreate("nisn")} />
                      {createErrors.nisn && <p className="text-xs text-red-600">{createErrors.nisn.message}</p>}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <Label htmlFor="create-nama">Nama Lengkap Siswa *</Label>
                    <Input id="create-nama" placeholder="Nama lengkap siswa" {...registerCreate("nama")} />
                    {createErrors.nama && <p className="text-xs text-red-600">{createErrors.nama.message}</p>}
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label htmlFor="create-jenisKelamin">Jenis Kelamin *</Label>
                      <SelectField id="create-jenisKelamin" {...registerCreate("jenisKelamin")}>
                        <option value="L">Laki-laki (L)</option>
                        <option value="P">Perempuan (P)</option>
                      </SelectField>
                      {createErrors.jenisKelamin && (
                        <p className="text-xs text-red-600">{createErrors.jenisKelamin.message}</p>
                      )}
                    </div>

                    <div className="space-y-1">
                      <Label htmlFor="create-kelasId">Kelas</Label>
                      <SelectField id="create-kelasId" {...registerCreate("kelasId")}>
                        <option value="">-- Pilih Kelas --</option>
                        {kelasOptions.map((k) => (
                          <option key={k.id} value={k.id}>
                            {formatKelasOptionLabel(k)}
                          </option>
                        ))}
                      </SelectField>
                      {kelasOptions.length === 0 && (
                        <p className="text-[11px] text-amber-700">
                          Belum ada kelas pada jenjang aktif. Atur di /tu-umum/mapel-jadwal.
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label htmlFor="create-tempatLahir">Tempat Lahir *</Label>
                      <Input id="create-tempatLahir" placeholder="Kota/Kabupaten" {...registerCreate("tempatLahir")} />
                      {createErrors.tempatLahir && (
                        <p className="text-xs text-red-600">{createErrors.tempatLahir.message}</p>
                      )}
                    </div>

                    <div className="space-y-1">
                      <Label htmlFor="create-tanggalLahir">Tanggal Lahir *</Label>
                      <Input id="create-tanggalLahir" type="date" {...registerCreate("tanggalLahir")} />
                      {createErrors.tanggalLahir && (
                        <p className="text-xs text-red-600">{createErrors.tanggalLahir.message}</p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Kolom Kanan: Data Orang Tua & Domisili */}
                <div className="space-y-3">
                  <h4 className="text-xs font-semibold uppercase text-slate-500 tracking-wider border-b pb-1">
                    Data Orang Tua & Domisili
                  </h4>

                  <div className="space-y-1">
                    <Label htmlFor="create-namaAyah">Nama Ayah Kandung *</Label>
                    <Input id="create-namaAyah" placeholder="Nama ayah" {...registerCreate("namaAyah")} />
                    {createErrors.namaAyah && (
                      <p className="text-xs text-red-600">{createErrors.namaAyah.message}</p>
                    )}
                  </div>

                  <div className="space-y-1">
                    <Label htmlFor="create-namaIbu">Nama Ibu Kandung *</Label>
                    <Input id="create-namaIbu" placeholder="Nama ibu" {...registerCreate("namaIbu")} />
                    {createErrors.namaIbu && (
                      <p className="text-xs text-red-600">{createErrors.namaIbu.message}</p>
                    )}
                  </div>

                  <div className="space-y-1">
                    <Label htmlFor="create-alamat">Alamat Lengkap *</Label>
                    <textarea
                      id="create-alamat"
                      rows={3}
                      className="w-full rounded-md border border-slate-300 p-2 text-sm focus:border-blue-500 focus:outline-none"
                      placeholder="Jalan, RT/RW, Kelurahan, Kecamatan, Kota"
                      {...registerCreate("alamat")}
                    />
                    {createErrors.alamat && <p className="text-xs text-red-600">{createErrors.alamat.message}</p>}
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t border-slate-100">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setOpenCreateModal(false)}
                  disabled={isSubmittingCreate}
                >
                  Batal
                </Button>
                <Button type="submit" size="sm" disabled={isSubmittingCreate} className="bg-blue-600 hover:bg-blue-700">
                  {isSubmittingCreate ? "Menyimpan..." : "Simpan Siswa"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* POPUP MODAL: EDIT DATA SISWA */}
      {openEditModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto">
          <div className="w-full max-w-3xl rounded-lg bg-white p-6 shadow-xl animate-in fade-in zoom-in-95 duration-150 my-8">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
                <Pencil className="h-4 w-4 text-blue-600" />
                Edit Data Siswa
              </h3>
              <button
                type="button"
                onClick={() => setOpenEditModal(false)}
                className="text-slate-400 hover:text-slate-600 rounded-md p-1 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitEdit(onUpdateSiswa)} className="mt-4 space-y-4" noValidate>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Kolom Kiri: Data Pribadi & Akademik */}
                <div className="space-y-3">
                  <h4 className="text-xs font-semibold uppercase text-slate-500 tracking-wider border-b pb-1">
                    Data Pribadi & Akademik
                  </h4>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label htmlFor="edit-nis">NIS *</Label>
                      <Input id="edit-nis" {...registerEdit("nis")} />
                      {editErrors.nis && <p className="text-xs text-red-600">{editErrors.nis.message}</p>}
                    </div>

                    <div className="space-y-1">
                      <Label htmlFor="edit-nisn">NISN *</Label>
                      <Input id="edit-nisn" {...registerEdit("nisn")} />
                      {editErrors.nisn && <p className="text-xs text-red-600">{editErrors.nisn.message}</p>}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <Label htmlFor="edit-nama">Nama Lengkap Siswa *</Label>
                    <Input id="edit-nama" {...registerEdit("nama")} />
                    {editErrors.nama && <p className="text-xs text-red-600">{editErrors.nama.message}</p>}
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label htmlFor="edit-jenisKelamin">Jenis Kelamin *</Label>
                      <SelectField id="edit-jenisKelamin" {...registerEdit("jenisKelamin")}>
                        <option value="L">Laki-laki (L)</option>
                        <option value="P">Perempuan (P)</option>
                      </SelectField>
                      {editErrors.jenisKelamin && (
                        <p className="text-xs text-red-600">{editErrors.jenisKelamin.message}</p>
                      )}
                    </div>

                    <div className="space-y-1">
                      <Label htmlFor="edit-kelasId">Kelas</Label>
                      <SelectField id="edit-kelasId" {...registerEdit("kelasId")}>
                        <option value="">-- Belum Masuk Kelas --</option>
                        {editKelasOptions.map((k) => (
                          <option key={k.id} value={k.id}>
                            {formatKelasOptionLabel(k)}
                          </option>
                        ))}
                      </SelectField>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label htmlFor="edit-tempatLahir">Tempat Lahir *</Label>
                      <Input id="edit-tempatLahir" {...registerEdit("tempatLahir")} />
                      {editErrors.tempatLahir && (
                        <p className="text-xs text-red-600">{editErrors.tempatLahir.message}</p>
                      )}
                    </div>

                    <div className="space-y-1">
                      <Label htmlFor="edit-tanggalLahir">Tanggal Lahir *</Label>
                      <Input id="edit-tanggalLahir" type="date" {...registerEdit("tanggalLahir")} />
                      {editErrors.tanggalLahir && (
                        <p className="text-xs text-red-600">{editErrors.tanggalLahir.message}</p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Kolom Kanan: Data Orang Tua & Domisili */}
                <div className="space-y-3">
                  <h4 className="text-xs font-semibold uppercase text-slate-500 tracking-wider border-b pb-1">
                    Data Orang Tua & Domisili
                  </h4>

                  <div className="space-y-1">
                    <Label htmlFor="edit-namaAyah">Nama Ayah Kandung *</Label>
                    <Input id="edit-namaAyah" {...registerEdit("namaAyah")} />
                    {editErrors.namaAyah && (
                      <p className="text-xs text-red-600">{editErrors.namaAyah.message}</p>
                    )}
                  </div>

                  <div className="space-y-1">
                    <Label htmlFor="edit-namaIbu">Nama Ibu Kandung *</Label>
                    <Input id="edit-namaIbu" {...registerEdit("namaIbu")} />
                    {editErrors.namaIbu && (
                      <p className="text-xs text-red-600">{editErrors.namaIbu.message}</p>
                    )}
                  </div>

                  <div className="space-y-1">
                    <Label htmlFor="edit-alamat">Alamat Lengkap *</Label>
                    <textarea
                      id="edit-alamat"
                      rows={3}
                      className="w-full rounded-md border border-slate-300 p-2 text-sm focus:border-blue-500 focus:outline-none"
                      {...registerEdit("alamat")}
                    />
                    {editErrors.alamat && <p className="text-xs text-red-600">{editErrors.alamat.message}</p>}
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t border-slate-100">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setOpenEditModal(false)}
                  disabled={isSubmittingEdit}
                >
                  Batal
                </Button>
                <Button type="submit" size="sm" disabled={isSubmittingEdit} className="bg-blue-600 hover:bg-blue-700">
                  {isSubmittingEdit ? "Menyimpan..." : "Simpan Perubahan"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* POPUP MODAL: IMPOR DATA CSV / EXCEL */}
      {openImportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto">
          <div className="w-full max-w-lg rounded-lg bg-white p-6 shadow-xl animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
                <FileSpreadsheet className="h-5 w-5 text-emerald-600" />
                Impor Data Siswa (FR-TU-05)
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
              <div className="rounded-md bg-emerald-50 p-3 text-xs text-emerald-900 border border-emerald-200 space-y-2">
                <p className="font-semibold">1. Unduh Template Resmi (Sesuai Isi Tabel):</p>
                <p className="text-[11px] text-emerald-800">
                  Template Excel sudah dilengkapi lembar <strong>Panduan Pengisian</strong> dan daftar kelas aktif sekolah Anda.
                </p>
                <div className="flex flex-wrap gap-2 pt-0.5">
                  <a
                    href="/api/siswa/template?format=xlsx"
                    download="template-impor-siswa.xlsx"
                    className="inline-flex h-8 items-center gap-1.5 rounded-md bg-emerald-700 px-3 text-xs font-medium text-white shadow-sm hover:bg-emerald-800 transition"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download Template Excel (.xlsx)
                  </a>
                  <a
                    href="/api/siswa/template?format=csv"
                    download="template-impor-siswa.csv"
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
                    <code className="bg-white px-1 rounded">NIS</code>,{" "}
                    <code className="bg-white px-1 rounded">NISN</code>,{" "}
                    <code className="bg-white px-1 rounded">Nama Siswa</code>,{" "}
                    <code className="bg-white px-1 rounded">L/P</code> (isi <strong>L</strong> /{" "}
                    <strong>P</strong> atau Laki-laki / Perempuan),{" "}
                    <code className="bg-white px-1 rounded">Nama Ayah</code>,{" "}
                    <code className="bg-white px-1 rounded">Nama Ibu</code>.
                  </li>
                  <li>
                    <strong>Kolom Opsional:</strong>{" "}
                    <code className="bg-white px-1 rounded">Kelas</code> (isi sesuai kelas aktif, mis. <strong>1</strong> atau <strong>Kelas 1</strong>),{" "}
                    <code className="bg-white px-1 rounded">Tempat Lahir</code>,{" "}
                    <code className="bg-white px-1 rounded">Tanggal Lahir</code> (YYYY-MM-DD atau DD/MM/YYYY),{" "}
                    <code className="bg-white px-1 rounded">Alamat</code>. Jika dikosongkan, sistem mengisi nilai bawaan dan bisa dilengkapi nanti lewat tombol Edit.
                  </li>
                </ul>
              </div>

              <form onSubmit={handleImport} className="space-y-3">
                <div className="space-y-1">
                  <Label htmlFor="import-file">Pilih Berkas (.csv / .xlsx)</Label>
                  <Input
                    id="import-file"
                    type="file"
                    accept=".csv,.xlsx"
                    onChange={(e) => setImportFile(e.target.files?.[0] ?? null)}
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
                  <Button type="submit" size="sm" disabled={importing || !importFile} className="bg-emerald-600 hover:bg-emerald-700">
                    {importing ? "Memproses Impor..." : "Unggah & Impor Siswa"}
                  </Button>
                </div>
              </form>

              {importReport && (
                <div className="space-y-2 border-t pt-3">
                  <div className="flex flex-wrap gap-2 text-xs">
                    <Badge variant="success">Berhasil Disimpan: {importReport.berhasilCount}</Badge>
                    <Badge variant={importReport.gagalCount > 0 ? "danger" : "secondary"}>
                      Gagal: {importReport.gagalCount}
                    </Badge>
                  </div>
                  {importReport.barisGagal.length > 0 && (
                    <div className="max-h-48 overflow-auto rounded border border-red-200 bg-red-50 p-2 text-xs text-red-800 space-y-1">
                      <p className="font-semibold">Rincian Baris Gagal:</p>
                      {importReport.barisGagal.map((g, idx) => (
                        <p key={idx} className="text-[11px]">
                          <strong>Baris {g.baris}</strong> ({g.nis || "-"} / {g.nama || "-"}): {g.alasan}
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
