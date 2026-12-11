"use client";

import React, { useEffect, useRef, useState } from "react";
import { Plus, X, Pencil, Trash2, BookOpen, School, Layers } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SelectField } from "@/components/ui/select-field";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";

interface TahunAjaranItem {
  id: string;
  nama: string;
  semester: "GANJIL" | "GENAP";
  isAktif: boolean;
}

interface KelasItem {
  id: string;
  nama: string;
  jenjang: string;
  tahunAjaranId: string;
  waliKelas: { id: string; nama: string } | null;
  _count?: { siswa: number };
}

interface MapelItem {
  id: string;
  kode: string;
  nama: string;
  jenjang: string;
  _count?: {
    jadwal: number;
    tugas: number;
    jurnal: number;
    nilaiFormatif: number;
    nilaiSumatif: number;
    nilaiSTS: number;
    nilaiSAS: number;
    nilaiMapel: number;
  };
}

interface JadwalItem {
  id: string;
  hari: string;
  jamMulai: string;
  jamSelesai: string;
  mapel: { id: string; kode: string; nama: string };
  kelas: { id: string; nama: string };
  guru: { id: string; nama: string };
}

interface GuruOption {
  id: string;
  nama: string;
  peran: string;
}

interface JenjangOption {
  id: string;
  kode: string;
  nama: string;
  urutan: number;
  isAktif: boolean;
  kelasCount?: number;
  mapelCount?: number;
  bobotCount?: number;
}

export function MapelJadwalManager({
  initialTahun,
  initialKelas,
  initialMapel,
  initialJadwal,
  guruList,
  initialJenjang,
  readOnly = false,
}: {
  initialTahun: TahunAjaranItem[];
  initialKelas: KelasItem[];
  initialMapel: MapelItem[];
  initialJadwal: JadwalItem[];
  guruList: GuruOption[];
  initialJenjang: JenjangOption[];
  readOnly?: boolean;
}) {
  const [tahunList, setTahunList] = useState(initialTahun);
  const [kelasList, setKelasList] = useState(initialKelas);
  const [mapelList, setMapelList] = useState(initialMapel);
  const [jadwalList, setJadwalList] = useState(initialJadwal);
  const [gurus, setGurus] = useState(guruList);
  const [jenjangList, setJenjangList] = useState(initialJenjang);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const feedbackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (error) {
      feedbackRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, [error]);

  const activeTahun = tahunList.find((t) => t.isAktif) ?? tahunList[0];
  const activeJenjangs = jenjangList.filter((j) => j.isAktif);
  const defaultJenjangKode = activeJenjangs[0]?.kode ?? jenjangList[0]?.kode ?? "";

  // Form Master Jenjang
  const [jenjangKode, setJenjangKode] = useState("");
  const [jenjangNama, setJenjangNama] = useState("");
  const [jenjangUrutan, setJenjangUrutan] = useState(String((initialJenjang.length || 0) + 1));
  const [openEditJenjangModal, setOpenEditJenjangModal] = useState(false);
  const [editJenjangId, setEditJenjangId] = useState("");
  const [editJenjangKode, setEditJenjangKode] = useState("");
  const [editJenjangNama, setEditJenjangNama] = useState("");
  const [editJenjangUrutan, setEditJenjangUrutan] = useState("1");
  const [editJenjangError, setEditJenjangError] = useState<string | null>(null);
  const [editJenjangSubmitting, setEditJenjangSubmitting] = useState(false);

  // Form Kelas
  const [kelasNama, setKelasNama] = useState("");
  const [kelasJenjang, setKelasJenjang] = useState(defaultJenjangKode);
  const [waliKelasId, setWaliKelasId] = useState("");

  // Modal Tambah Guru Cepat
  const [openGuruModal, setOpenGuruModal] = useState(false);
  const [newGuruNama, setNewGuruNama] = useState("");
  const [newGuruUsername, setNewGuruUsername] = useState("");
  const [newGuruKontak, setNewGuruKontak] = useState("");
  const [newGuruPassword, setNewGuruPassword] = useState("Password123!");
  const [newGuruPeran, setNewGuruPeran] = useState<"GURU_KELAS" | "GURU_BIDANG" | "TIM_KEAGAMAAN">("GURU_KELAS");
  const [guruModalError, setGuruModalError] = useState<string | null>(null);
  const [guruModalSubmitting, setGuruModalSubmitting] = useState(false);

  // Modal & Aksi Edit Kelas & Wali Kelas
  const [openEditKelasModal, setOpenEditKelasModal] = useState(false);
  const [editKelasId, setEditKelasId] = useState("");
  const [editKelasNama, setEditKelasNama] = useState("");
  const [editKelasJenjang, setEditKelasJenjang] = useState(defaultJenjangKode);
  const [editKelasWaliId, setEditKelasWaliId] = useState("");
  const [editKelasSubmitting, setEditKelasSubmitting] = useState(false);
  const [editKelasError, setEditKelasError] = useState<string | null>(null);
  const [filterKelasJenjang, setFilterKelasJenjang] = useState<string>("ALL");

  // Modal & Aksi Edit Mata Pelajaran
  const [openEditMapelModal, setOpenEditMapelModal] = useState(false);
  const [editMapelId, setEditMapelId] = useState("");
  const [editMapelKode, setEditMapelKode] = useState("");
  const [editMapelNama, setEditMapelNama] = useState("");
  const [editMapelJenjang, setEditMapelJenjang] = useState(defaultJenjangKode);
  const [editMapelSubmitting, setEditMapelSubmitting] = useState(false);
  const [editMapelError, setEditMapelError] = useState<string | null>(null);
  const [filterMapelJenjang, setFilterMapelJenjang] = useState<string>("ALL");

  // Modal Hapus Paksa Mata Pelajaran
  const [forceDeleteMapel, setForceDeleteMapel] = useState<MapelItem | null>(null);
  const [forceDeleteConfirmed, setForceDeleteConfirmed] = useState(false);
  const [forceDeleteSubmitting, setForceDeleteSubmitting] = useState(false);
  const [forceDeleteError, setForceDeleteError] = useState<string | null>(null);

  // Form Mapel
  const [mapelKode, setMapelKode] = useState("");
  const [mapelNama, setMapelNama] = useState("");
  const [mapelJenjang, setMapelJenjang] = useState(defaultJenjangKode);

  // Form Jadwal
  const [jMapelId, setJMapelId] = useState(initialMapel[0]?.id ?? "");
  const [jKelasId, setJKelasId] = useState(initialKelas[0]?.id ?? "");
  const [jGuruId, setJGuruId] = useState(guruList[0]?.id ?? "");
  const [jHari, setJHari] = useState("SENIN");
  const [jMulai, setJMulai] = useState("07:30");
  const [jSelesai, setJSelesai] = useState("08:50");

  async function refreshAll() {
    const [rT, rK, rM, rJ, rJen] = await Promise.all([
      fetch("/api/tahun-ajaran").then((r) => r.json()),
      fetch("/api/kelas").then((r) => r.json()),
      fetch("/api/mapel").then((r) => r.json()),
      fetch("/api/jadwal").then((r) => r.json()),
      fetch("/api/jenjang").then((r) => r.json()),
    ]);
    if (rT.data) setTahunList(rT.data);
    if (rK.data) {
      setKelasList(rK.data);
      if (!rK.data.some((k: KelasItem) => k.id === jKelasId)) {
        setJKelasId(rK.data[0]?.id ?? "");
      }
    }
    if (rM.data) {
      setMapelList(rM.data);
      if (!rM.data.some((m: MapelItem) => m.id === jMapelId)) {
        setJMapelId(rM.data[0]?.id ?? "");
      }
    }
    if (rJ.data) setJadwalList(rJ.data);
    if (rJen.data) {
      const nextJenjangs = rJen.data as JenjangOption[];
      setJenjangList(nextJenjangs);
      const nextDefault =
        nextJenjangs.find((j) => j.isAktif)?.kode ?? nextJenjangs[0]?.kode ?? "";
      if (nextDefault) {
        if (!nextJenjangs.some((j) => j.isAktif && j.kode === kelasJenjang)) {
          setKelasJenjang(nextDefault);
        }
        if (!nextJenjangs.some((j) => j.isAktif && j.kode === mapelJenjang)) {
          setMapelJenjang(nextDefault);
        }
      }
    }
  }

  async function handleCreateJenjang(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    const res = await fetch("/api/jenjang", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kode: jenjangKode.trim(),
        nama: jenjangNama.trim(),
        urutan: Number(jenjangUrutan || 0),
        isAktif: true,
      }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(json.error || "Gagal menambah master jenjang.");
      return;
    }
    setJenjangKode("");
    setJenjangNama("");
    setJenjangUrutan(String(jenjangList.length + 2));
    setSuccess(`Jenjang "${json.data.nama}" (${json.data.kode}) berhasil ditambahkan.`);
    await refreshAll();
  }

  async function handleApplyPresetJenjang(preset: "SD" | "SMP" | "SMA") {
    if (
      !window.confirm(
        `Tambahkan preset jenjang ${preset} ke Master Data Jenjang? Data jenjang yang sudah ada tidak akan dihapus.`
      )
    ) {
      return;
    }
    setError(null);
    setSuccess(null);
    const res = await fetch("/api/jenjang", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ preset }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(json.error || "Gagal menerapkan preset jenjang.");
      return;
    }
    setSuccess(`Preset jenjang ${preset} berhasil diterapkan.`);
    await refreshAll();
  }

  function startEditJenjang(j: JenjangOption) {
    setEditJenjangId(j.id);
    setEditJenjangKode(j.kode);
    setEditJenjangNama(j.nama);
    setEditJenjangUrutan(String(j.urutan));
    setEditJenjangError(null);
    setOpenEditJenjangModal(true);
  }

  async function handleUpdateJenjang(e: React.FormEvent) {
    e.preventDefault();
    setEditJenjangError(null);
    setEditJenjangSubmitting(true);
    try {
      const res = await fetch(`/api/jenjang/${editJenjangId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kode: editJenjangKode.trim(),
          nama: editJenjangNama.trim(),
          urutan: Number(editJenjangUrutan || 0),
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setEditJenjangError(json.error || "Gagal memperbarui jenjang.");
        return;
      }
      setOpenEditJenjangModal(false);
      setSuccess(`Jenjang "${json.data.nama}" (${json.data.kode}) berhasil diperbarui.`);
      await refreshAll();
    } finally {
      setEditJenjangSubmitting(false);
    }
  }

  async function handleToggleJenjangAktif(j: JenjangOption) {
    setError(null);
    setSuccess(null);
    const res = await fetch(`/api/jenjang/${j.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isAktif: !j.isAktif }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(json.error || "Gagal mengubah status jenjang.");
      return;
    }
    setSuccess(
      `Jenjang "${j.nama}" kini ${json.data.isAktif ? "AKTIF" : "NONAKTIF"}.`
    );
    await refreshAll();
  }

  async function handleDeleteJenjang(j: JenjangOption) {
    if (!window.confirm(`Yakin ingin menghapus jenjang "${j.nama}" (${j.kode})?`)) return;
    setError(null);
    setSuccess(null);
    const res = await fetch(`/api/jenjang/${j.id}`, { method: "DELETE" });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(json.error || "Gagal menghapus jenjang.");
      return;
    }
    setSuccess(`Jenjang "${j.nama}" berhasil dihapus.`);
    await refreshAll();
  }

  function getEditJenjangOptions(currentKode: string) {
    const hasCurrent = activeJenjangs.some((j) => j.kode === currentKode);
    if (hasCurrent || !currentKode) return activeJenjangs;
    const found = jenjangList.find((j) => j.kode === currentKode);
    return [
      found ?? { id: `legacy-${currentKode}`, kode: currentKode, nama: `Kelas ${currentKode} (Nonaktif)`, urutan: 999, isAktif: false },
      ...activeJenjangs,
    ];
  }

  async function handleCreateKelas(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    if (!activeTahun) {
      setError("Tahun ajaran aktif belum tersedia.");
      return;
    }
    const res = await fetch("/api/kelas", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        nama: kelasNama,
        jenjang: kelasJenjang,
        tahunAjaranId: activeTahun.id,
        waliKelasId: waliKelasId || null,
      }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(json.error || "Gagal membuat kelas.");
      return;
    }
    setKelasNama("");
    setSuccess(`Kelas ${json.data.nama} berhasil ditambahkan.`);
    await refreshAll();
  }

  async function handleCreateMapel(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    const res = await fetch("/api/mapel", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kode: mapelKode,
        nama: mapelNama,
        jenjang: mapelJenjang,
      }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(json.error || "Gagal menyimpan mata pelajaran.");
      return;
    }
    setMapelKode("");
    setMapelNama("");
    setSuccess(`Mata pelajaran ${json.data.nama} berhasil ditambahkan.`);
    await refreshAll();
  }

  function startEditKelas(k: KelasItem) {
    setEditKelasId(k.id);
    setEditKelasNama(k.nama);
    setEditKelasJenjang(k.jenjang);
    setEditKelasWaliId(k.waliKelas?.id ?? "");
    setEditKelasError(null);
    setOpenEditKelasModal(true);
  }

  async function handleUpdateKelas(e: React.FormEvent) {
    e.preventDefault();
    setEditKelasError(null);
    setEditKelasSubmitting(true);
    try {
      const res = await fetch(`/api/kelas/${editKelasId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nama: editKelasNama.trim(),
          jenjang: editKelasJenjang,
          tahunAjaranId: activeTahun?.id,
          waliKelasId: editKelasWaliId || null,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setEditKelasError(json.error || "Gagal memperbarui kelas.");
        return;
      }
      setSuccess(`Kelas ${json.data.nama} berhasil diperbarui.`);
      setOpenEditKelasModal(false);
      await refreshAll();
    } finally {
      setEditKelasSubmitting(false);
    }
  }

  async function handleDeleteKelas(id: string, nama: string) {
    if (!window.confirm(`Yakin ingin menghapus kelas "${nama}"?`)) return;
    setError(null);
    setSuccess(null);
    const res = await fetch(`/api/kelas/${id}`, { method: "DELETE" });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(json.error || "Gagal menghapus kelas.");
      return;
    }
    setSuccess(`Kelas "${nama}" berhasil dihapus.`);
    await refreshAll();
  }

  function startEditMapel(m: MapelItem) {
    setEditMapelId(m.id);
    setEditMapelKode(m.kode);
    setEditMapelNama(m.nama);
    setEditMapelJenjang(m.jenjang);
    setEditMapelError(null);
    setOpenEditMapelModal(true);
  }

  async function handleUpdateMapel(e: React.FormEvent) {
    e.preventDefault();
    setEditMapelError(null);
    setEditMapelSubmitting(true);
    try {
      const res = await fetch(`/api/mapel/${editMapelId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kode: editMapelKode.trim(),
          nama: editMapelNama.trim(),
          jenjang: editMapelJenjang,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setEditMapelError(json.error || "Gagal memperbarui mata pelajaran.");
        return;
      }
      setSuccess(`Mata pelajaran ${json.data.nama} berhasil diperbarui.`);
      setOpenEditMapelModal(false);
      await refreshAll();
    } finally {
      setEditMapelSubmitting(false);
    }
  }

  async function handleDeleteMapel(m: MapelItem) {
    const mc = m._count;
    const nilaiCount =
      (mc?.nilaiFormatif ?? 0) +
      (mc?.nilaiSumatif ?? 0) +
      (mc?.nilaiSTS ?? 0) +
      (mc?.nilaiSAS ?? 0) +
      (mc?.nilaiMapel ?? 0);
    const usageCount =
      (mc?.jadwal ?? 0) + (mc?.tugas ?? 0) + (mc?.jurnal ?? 0) + nilaiCount;

    if (usageCount > 0) {
      setForceDeleteMapel(m);
      setForceDeleteConfirmed(false);
      setForceDeleteError(null);
      return;
    }

    if (!window.confirm(`Yakin ingin menghapus mata pelajaran "${m.nama}"?`)) return;
    setError(null);
    setSuccess(null);
    const res = await fetch(`/api/mapel/${m.id}`, { method: "DELETE" });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      if (res.status === 409) {
        setForceDeleteMapel(m);
        setForceDeleteConfirmed(false);
        setForceDeleteError(json.error || null);
        return;
      }
      setError(json.error || "Gagal menghapus mata pelajaran.");
      return;
    }
    setSuccess(`Mata pelajaran "${m.nama}" berhasil dihapus.`);
    await refreshAll();
  }

  async function handleConfirmForceDeleteMapel() {
    if (!forceDeleteMapel || !forceDeleteConfirmed) return;
    setForceDeleteError(null);
    setForceDeleteSubmitting(true);
    try {
      const res = await fetch(`/api/mapel/${forceDeleteMapel.id}?force=true`, {
        method: "DELETE",
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setForceDeleteError(json.error || "Gagal menghapus paksa mata pelajaran.");
        return;
      }
      const deletedName = forceDeleteMapel.nama;
      setForceDeleteMapel(null);
      setForceDeleteConfirmed(false);
      setSuccess(
        `Mata pelajaran "${deletedName}" beserta seluruh data terkait berhasil dihapus permanen.`
      );
      await refreshAll();
    } finally {
      setForceDeleteSubmitting(false);
    }
  }

  async function handleCreateJadwal(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    if (!activeTahun) {
      setError("Tahun ajaran aktif belum tersedia.");
      return;
    }
    const res = await fetch("/api/jadwal", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mapelId: jMapelId,
        kelasId: jKelasId,
        tahunAjaranId: activeTahun.id,
        guruId: jGuruId,
        hari: jHari,
        jamMulai: jMulai,
        jamSelesai: jSelesai,
      }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(json.error || "Gagal menyimpan jadwal.");
      return;
    }
    setSuccess("Jadwal mata pelajaran berhasil ditambahkan.");
    await refreshAll();
  }

  async function handleDeleteJadwal(id: string) {
    setError(null);
    const res = await fetch(`/api/jadwal/${id}`, { method: "DELETE" });
    if (!res.ok) {
      const json = await res.json().catch(() => ({}));
      setError(json.error || "Gagal menghapus jadwal.");
      return;
    }
    await refreshAll();
  }

  async function handleCreateGuruCepat(e: React.FormEvent) {
    e.preventDefault();
    setGuruModalError(null);
    setGuruModalSubmitting(true);
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nama: newGuruNama.trim(),
          username: newGuruUsername.trim().toLowerCase(),
          kontak: newGuruKontak.trim() || undefined,
          password: newGuruPassword,
          peran: newGuruPeran,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setGuruModalError(json.error || "Gagal menambahkan guru.");
        return;
      }

      const createdUser = json.data;
      setGurus((prev) => [...prev, createdUser]);

      if (createdUser.peran === "GURU_KELAS") {
        setWaliKelasId(createdUser.id);
      } else {
        setJGuruId(createdUser.id);
      }

      setSuccess(`Guru ${createdUser.nama} berhasil ditambahkan dan otomatis dipilih.`);
      setNewGuruNama("");
      setNewGuruUsername("");
      setNewGuruKontak("");
      setNewGuruPassword("Password123!");
      setNewGuruPeran("GURU_KELAS");
      setOpenGuruModal(false);
    } finally {
      setGuruModalSubmitting(false);
    }
  }

  const waliOptions = gurus.filter((g) => g.peran === "GURU_KELAS");

  const filteredKelasList = kelasList.filter((k) =>
    filterKelasJenjang === "ALL" ? true : k.jenjang === filterKelasJenjang
  );

  const filteredMapelList = mapelList.filter((m) =>
    filterMapelJenjang === "ALL" ? true : m.jenjang === filterMapelJenjang
  );

  return (
    <div className="space-y-6">
      {readOnly && (
        <Alert variant="info">
          Mode Pantau Super Admin (Baca-Saja): menampilkan daftar kelas, mapel, dan jadwal.
        </Alert>
      )}
      <div ref={feedbackRef} className="space-y-2">
        {error && <Alert variant="error">{error}</Alert>}
        {success && <Alert variant="success">{success}</Alert>}
      </div>

      {!readOnly && (
      <>
      <Card className="border-slate-200 shadow-sm">
        <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-100 bg-slate-50/50 pb-3">
          <div className="flex items-center gap-2">
            <Layers className="h-5 w-5 text-emerald-600" />
            <div>
              <CardTitle className="text-base font-semibold text-slate-900">
                Master Data Jenjang / Tingkat Kelas ({jenjangList.length})
              </CardTitle>
              <p className="text-xs text-slate-500 mt-0.5">
                Tentukan sendiri daftar jenjang/tingkat kelas yang muncul pada dropdown Kelas, Mapel, dan Bobot Nilai.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <Button type="button" variant="outline" size="sm" onClick={() => handleApplyPresetJenjang("SD")}>
              + Preset SD (1–6)
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={() => handleApplyPresetJenjang("SMP")}>
              + Preset SMP (7–9)
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={() => handleApplyPresetJenjang("SMA")}>
              + Preset SMA (X–XII)
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4 pt-4">
          <form onSubmit={handleCreateJenjang} className="grid grid-cols-1 gap-3 sm:grid-cols-4 items-end">
            <div className="space-y-1">
              <Label htmlFor="jenjangKode">Kode Jenjang *</Label>
              <Input
                id="jenjangKode"
                value={jenjangKode}
                onChange={(e) => setJenjangKode(e.target.value)}
                placeholder="Mis. 1 atau X"
                required
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="jenjangNama">Nama / Label Tampil *</Label>
              <Input
                id="jenjangNama"
                value={jenjangNama}
                onChange={(e) => setJenjangNama(e.target.value)}
                placeholder="Mis. Kelas 1"
                required
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="jenjangUrutan">Urutan</Label>
              <Input
                id="jenjangUrutan"
                type="number"
                min={0}
                value={jenjangUrutan}
                onChange={(e) => setJenjangUrutan(e.target.value)}
              />
            </div>
            <Button type="submit" size="sm">
              <Plus className="h-4 w-4 mr-1" />
              Tambah Jenjang
            </Button>
          </form>

          <div className="overflow-x-auto border border-slate-200 rounded-md">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 uppercase text-slate-500">
                  <th className="py-2 px-3">Urutan</th>
                  <th className="py-2 px-3">Kode</th>
                  <th className="py-2 px-3">Nama Tampil</th>
                  <th className="py-2 px-3 text-center">Dipakai</th>
                  <th className="py-2 px-3 text-center">Status</th>
                  <th className="py-2 px-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {jenjangList.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-4 text-center text-slate-500">
                      Belum ada master jenjang. Tambahkan atau gunakan tombol Preset.
                    </td>
                  </tr>
                ) : (
                  jenjangList.map((j) => {
                    const usedTotal = (j.kelasCount ?? 0) + (j.mapelCount ?? 0) + (j.bobotCount ?? 0);
                    return (
                      <tr key={j.id} className="hover:bg-slate-50/70">
                        <td className="py-2 px-3 font-mono text-slate-600">{j.urutan}</td>
                        <td className="py-2 px-3 font-mono font-semibold text-slate-900">{j.kode}</td>
                        <td className="py-2 px-3 font-medium text-slate-800">{j.nama}</td>
                        <td className="py-2 px-3 text-center text-slate-600">
                          {j.kelasCount ?? 0} kls / {j.mapelCount ?? 0} mpl
                        </td>
                        <td className="py-2 px-3 text-center">
                          <Badge variant={j.isAktif ? "success" : "secondary"}>
                            {j.isAktif ? "Aktif" : "Nonaktif"}
                          </Badge>
                        </td>
                        <td className="py-2 px-3 text-right">
                          <div className="inline-flex items-center gap-1">
                            <Button type="button" variant="outline" size="sm" className="h-6 px-2 text-[11px]" onClick={() => startEditJenjang(j)}>
                              Edit
                            </Button>
                            <Button type="button" variant="outline" size="sm" className="h-6 px-2 text-[11px]" onClick={() => handleToggleJenjangAktif(j)}>
                              {j.isAktif ? "Nonaktifkan" : "Aktifkan"}
                            </Button>
                            {usedTotal === 0 && (
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="h-6 px-1.5 text-red-600 hover:bg-red-50"
                                onClick={() => handleDeleteJenjang(j)}
                                title="Hapus Jenjang"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Tambah Kelas & Wali Kelas</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreateKelas} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label>Nama Kelas *</Label>
                  <Input
                    value={kelasNama}
                    onChange={(e) => setKelasNama(e.target.value)}
                    placeholder="Contoh: 7A"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <Label>Jenjang *</Label>
                  <SelectField
                    value={kelasJenjang}
                    onChange={(e) => setKelasJenjang(e.target.value)}
                  >
                    {activeJenjangs.map((j) => (
                      <option key={j.id} value={j.kode}>
                        {j.nama} ({j.kode})
                      </option>
                    ))}
                  </SelectField>
                </div>
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <Label>Wali Kelas (Guru Kelas)</Label>
                  <button
                    type="button"
                    onClick={() => {
                      setGuruModalError(null);
                      setNewGuruPeran("GURU_KELAS");
                      setOpenGuruModal(true);
                    }}
                    className="text-xs text-blue-600 hover:text-blue-800 font-medium underline flex items-center gap-1"
                  >
                    <Plus className="h-3 w-3" />
                    Tambah Guru Baru
                  </button>
                </div>
                <SelectField
                  value={waliKelasId}
                  onChange={(e) => setWaliKelasId(e.target.value)}
                >
                  <option value="">-- Pilih Wali Kelas --</option>
                  {waliOptions.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.nama}
                    </option>
                  ))}
                </SelectField>
              </div>
              <Button type="submit" size="sm">
                Simpan Kelas
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Tambah Mata Pelajaran (FR-TU-02)</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreateMapel} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label>Kode Mapel *</Label>
                  <Input
                    value={mapelKode}
                    onChange={(e) => setMapelKode(e.target.value)}
                    placeholder="MTK-7"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <Label>Jenjang *</Label>
                  <SelectField
                    value={mapelJenjang}
                    onChange={(e) => setMapelJenjang(e.target.value)}
                  >
                    {activeJenjangs.map((j) => (
                      <option key={j.id} value={j.kode}>
                        {j.nama} ({j.kode})
                      </option>
                    ))}
                  </SelectField>
                </div>
              </div>
              <div className="space-y-1">
                <Label>Nama Mata Pelajaran *</Label>
                <Input
                  value={mapelNama}
                  onChange={(e) => setMapelNama(e.target.value)}
                  placeholder="Matematika"
                  required
                />
              </div>
              <Button type="submit" size="sm">
                Simpan Mata Pelajaran
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      {/* Grid Tabel Daftar Kelas & Daftar Mata Pelajaran */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Tabel Daftar Kelas & Wali Kelas */}
        <Card className="border-slate-200 shadow-sm">
          <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-100 bg-slate-50/50 pb-3">
            <div className="flex items-center gap-2">
              <School className="h-5 w-5 text-blue-600" />
              <div>
                <CardTitle className="text-base font-semibold text-slate-900">
                  Daftar Kelas & Wali ({kelasList.length})
                </CardTitle>
                <p className="text-xs text-slate-500 mt-0.5">
                  Kelola penugasan wali kelas atau edit/hapus kelas.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 self-start sm:self-auto">
              <Label className="text-xs text-slate-600 whitespace-nowrap">Filter:</Label>
              <SelectField
                value={filterKelasJenjang}
                onChange={(e) => setFilterKelasJenjang(e.target.value)}
                className="h-8 text-xs w-28"
              >
                <option value="ALL">Semua ({kelasList.length})</option>
                {jenjangList.map((j) => (
                  <option key={j.id} value={j.kode}>
                    {j.nama}
                  </option>
                ))}
              </SelectField>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase text-slate-500 bg-slate-50/60">
                    <th className="py-2.5 px-4 font-semibold">Kelas</th>
                    <th className="py-2.5 px-4 font-semibold">Wali Kelas</th>
                    <th className="py-2.5 px-4 font-semibold text-center">Siswa</th>
                    <th className="py-2.5 px-4 font-semibold text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredKelasList.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-6 text-center text-slate-500 text-sm">
                        Belum ada kelas untuk jenjang ini.
                      </td>
                    </tr>
                  ) : (
                    filteredKelasList.map((k) => (
                      <tr key={k.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-2.5 px-4">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-slate-900">{k.nama}</span>
                            <Badge variant="secondary" className="text-[11px] px-1.5 py-0 font-normal">
                              Kls {k.jenjang}
                            </Badge>
                          </div>
                        </td>
                        <td className="py-2.5 px-4">
                          {k.waliKelas ? (
                            <span className="font-medium text-slate-800 flex items-center gap-1.5 text-xs">
                              <span className="h-2 w-2 rounded-full bg-emerald-500 inline-block flex-shrink-0" />
                              {k.waliKelas.nama}
                            </span>
                          ) : (
                            <span className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded px-1.5 py-0.5 inline-block">
                              Belum Ditentukan
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-4 text-center">
                          <span className="text-xs text-slate-600 font-mono">
                            {k._count?.siswa ?? 0}
                          </span>
                        </td>
                        <td className="py-2.5 px-4 text-right">
                          {!readOnly ? (
                            <div className="flex items-center justify-end gap-1.5">
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-7 px-2.5 text-xs text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                                onClick={() => startEditKelas(k)}
                                title="Edit Kelas & Wali Kelas"
                              >
                                <Pencil className="h-3.5 w-3.5 mr-1" />
                                Edit
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-7 px-2 text-xs text-red-600 hover:text-red-700 hover:bg-red-50"
                                onClick={() => handleDeleteKelas(k.id, k.nama)}
                                title="Hapus Kelas"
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

        {/* Tabel Daftar Mata Pelajaran */}
        <Card className="border-slate-200 shadow-sm">
          <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-100 bg-slate-50/50 pb-3">
            <div className="flex items-center gap-2">
              <BookOpen className="h-5 w-5 text-indigo-600" />
              <div>
                <CardTitle className="text-base font-semibold text-slate-900">
                  Daftar Mata Pelajaran ({mapelList.length})
                </CardTitle>
                <p className="text-xs text-slate-500 mt-0.5">
                  Kelola mata pelajaran per jenjang. Klik Edit untuk mengubah atau Hapus untuk menghapus.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 self-start sm:self-auto">
              <Label className="text-xs text-slate-600 whitespace-nowrap">Filter Jenjang:</Label>
              <SelectField
                value={filterMapelJenjang}
                onChange={(e) => setFilterMapelJenjang(e.target.value)}
                className="h-8 text-xs w-32"
              >
                <option value="ALL">Semua ({mapelList.length})</option>
                {jenjangList.map((j) => (
                  <option key={j.id} value={j.kode}>
                    {j.nama}
                  </option>
                ))}
              </SelectField>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase text-slate-500 bg-slate-50/60">
                    <th className="py-2.5 px-4 font-semibold">Kode Mapel</th>
                    <th className="py-2.5 px-4 font-semibold">Nama Mata Pelajaran</th>
                    <th className="py-2.5 px-4 font-semibold text-center">Jenjang</th>
                    <th className="py-2.5 px-4 font-semibold text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredMapelList.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-6 text-center text-slate-500 text-sm">
                        Belum ada mata pelajaran untuk jenjang ini.
                      </td>
                    </tr>
                  ) : (
                    filteredMapelList.map((m) => {
                      const mc = m._count;
                      const nilaiCount =
                        (mc?.nilaiFormatif ?? 0) +
                        (mc?.nilaiSumatif ?? 0) +
                        (mc?.nilaiSTS ?? 0) +
                        (mc?.nilaiSAS ?? 0) +
                        (mc?.nilaiMapel ?? 0);
                      const usageCount =
                        (mc?.jadwal ?? 0) + (mc?.tugas ?? 0) + (mc?.jurnal ?? 0) + nilaiCount;

                      return (
                      <tr key={m.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-2.5 px-4 font-mono font-medium text-slate-900">
                          <Badge variant="secondary" className="font-mono bg-white">
                            {m.kode}
                          </Badge>
                        </td>
                        <td className="py-2.5 px-4">
                          <p className="font-medium text-slate-800">{m.nama}</p>
                          {usageCount > 0 && (
                            <p className="text-[11px] text-slate-500 mt-0.5">
                              Dipakai: {mc?.jadwal ?? 0} jadwal • {mc?.tugas ?? 0} tugas •{" "}
                              {mc?.jurnal ?? 0} jurnal • {nilaiCount} nilai
                            </p>
                          )}
                        </td>
                        <td className="py-2.5 px-4 text-center">
                          <Badge variant="secondary" className="text-xs">
                            Kelas {m.jenjang}
                          </Badge>
                        </td>
                        <td className="py-2.5 px-4 text-right">
                          {!readOnly ? (
                            <div className="flex items-center justify-end gap-1.5">
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-7 px-2.5 text-xs text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                                onClick={() => startEditMapel(m)}
                                title="Edit Mata Pelajaran"
                              >
                                <Pencil className="h-3.5 w-3.5 mr-1" />
                                Edit
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-7 px-2 text-xs text-red-600 hover:text-red-700 hover:bg-red-50"
                                onClick={() => handleDeleteMapel(m)}
                                title={
                                  usageCount > 0
                                    ? "Masih terhubung dengan jadwal/tugas/jurnal/nilai — klik untuk opsi Hapus Paksa"
                                    : "Hapus Mata Pelajaran"
                                }
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          ) : (
                            <span className="text-xs text-slate-400">Baca-saja</span>
                          )}
                        </td>
                      </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="border-slate-200 shadow-sm">
        <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-slate-100 bg-slate-50/50 pb-4">
          <div>
            <CardTitle className="text-base font-semibold text-slate-900">
              Tambah Jadwal Mapel Anti-Bentrok (FR-TU-02)
            </CardTitle>
            <p className="text-xs text-slate-500 mt-0.5">
              Tentukan kelas, mata pelajaran, guru pengampu, serta slot hari dan jam mengajar.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              setGuruModalError(null);
              setNewGuruPeran("GURU_BIDANG");
              setOpenGuruModal(true);
            }}
            className="text-xs text-blue-600 border-blue-200 hover:bg-blue-50 hover:text-blue-700 h-8 self-start sm:self-auto"
          >
            <Plus className="h-3.5 w-3.5 mr-1" />
            Tambah Guru Baru
          </Button>
        </CardHeader>
        <CardContent className="p-5">
          <form onSubmit={handleCreateJadwal} className="space-y-4">
            {/* Baris 1: Informasi Akademik */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="jKelasId" className="text-xs font-semibold text-slate-700">
                  Kelas *
                </Label>
                <SelectField id="jKelasId" value={jKelasId} onChange={(e) => setJKelasId(e.target.value)}>
                  {kelasList.map((k) => (
                    <option key={k.id} value={k.id}>
                      Kelas {k.nama} (Jenjang {k.jenjang})
                    </option>
                  ))}
                </SelectField>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="jMapelId" className="text-xs font-semibold text-slate-700">
                  Mata Pelajaran *
                </Label>
                <SelectField id="jMapelId" value={jMapelId} onChange={(e) => setJMapelId(e.target.value)}>
                  {mapelList.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.nama} ({m.kode} - Jenjang {m.jenjang})
                    </option>
                  ))}
                </SelectField>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between h-4">
                  <Label htmlFor="jGuruId" className="text-xs font-semibold text-slate-700">
                    Guru Pengampu *
                  </Label>
                  <button
                    type="button"
                    onClick={() => {
                      setGuruModalError(null);
                      setNewGuruPeran("GURU_BIDANG");
                      setOpenGuruModal(true);
                    }}
                    className="text-[11px] text-blue-600 hover:text-blue-800 font-medium underline flex items-center gap-0.5"
                    title="Tambah akun guru baru"
                  >
                    <Plus className="h-3 w-3" />
                    Guru Baru
                  </button>
                </div>
                <SelectField id="jGuruId" value={jGuruId} onChange={(e) => setJGuruId(e.target.value)}>
                  {gurus.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.nama} —{" "}
                      {g.peran === "GURU_KELAS"
                        ? "Guru Kelas"
                        : g.peran === "TIM_KEAGAMAAN"
                          ? "Tim Keagamaan"
                          : "Guru Bidang"}
                    </option>
                  ))}
                </SelectField>
              </div>
            </div>

            {/* Baris 2: Pengaturan Waktu & Aksi */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 items-end pt-1">
              <div className="space-y-1.5">
                <Label htmlFor="jHari" className="text-xs font-semibold text-slate-700">
                  Hari Mengajar *
                </Label>
                <SelectField id="jHari" value={jHari} onChange={(e) => setJHari(e.target.value)}>
                  {["SENIN", "SELASA", "RABU", "KAMIS", "JUMAT", "SABTU"].map((h) => (
                    <option key={h} value={h}>
                      {h}
                    </option>
                  ))}
                </SelectField>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="jMulai" className="text-xs font-semibold text-slate-700">
                  Jam Mulai *
                </Label>
                <Input
                  id="jMulai"
                  type="time"
                  value={jMulai}
                  onChange={(e) => setJMulai(e.target.value)}
                  className="h-10"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="jSelesai" className="text-xs font-semibold text-slate-700">
                  Jam Selesai *
                </Label>
                <Input
                  id="jSelesai"
                  type="time"
                  value={jSelesai}
                  onChange={(e) => setJSelesai(e.target.value)}
                  className="h-10"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Button type="submit" size="default" className="w-full h-10 font-medium shadow-sm">
                  Simpan Jadwal
                </Button>
              </div>
            </div>
          </form>
        </CardContent>
      </Card>
      </>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Daftar Jadwal Pelajaran ({jadwalList.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <th className="py-2 pr-4">Hari & Jam</th>
                  <th className="py-2 pr-4">Kelas</th>
                  <th className="py-2 pr-4">Mata Pelajaran</th>
                  <th className="py-2 pr-4">Guru</th>
                  <th className="py-2">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {jadwalList.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-4 text-center text-slate-500">
                      Belum ada jadwal tersimpan.
                    </td>
                  </tr>
                ) : (
                  jadwalList.map((j) => (
                    <tr key={j.id}>
                      <td className="py-2.5 pr-4">
                        <Badge variant="secondary">{j.hari}</Badge>{" "}
                        <span className="font-mono text-xs">
                          {j.jamMulai} - {j.jamSelesai}
                        </span>
                      </td>
                      <td className="py-2.5 pr-4 font-medium">{j.kelas.nama}</td>
                      <td className="py-2.5 pr-4">{j.mapel.nama}</td>
                      <td className="py-2.5 pr-4 text-slate-600">{j.guru.nama}</td>
                      <td className="py-2.5">
                        {!readOnly ? (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-red-600 hover:text-red-700"
                            onClick={() => handleDeleteJadwal(j.id)}
                          >
                            Hapus
                          </Button>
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

      {/* Modal Tambah Guru Cepat */}
      {openGuruModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-lg bg-white p-6 shadow-xl animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
                <Plus className="h-5 w-5 text-blue-600" />
                Tambah Guru Cepat
              </h3>
              <button
                type="button"
                onClick={() => setOpenGuruModal(false)}
                className="text-slate-400 hover:text-slate-600 rounded-md p-1 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {guruModalError && (
              <div className="mt-3">
                <Alert variant="error">{guruModalError}</Alert>
              </div>
            )}

            <form onSubmit={handleCreateGuruCepat} className="space-y-3.5 mt-4">
              <div className="space-y-1">
                <Label htmlFor="newGuruNama">Nama Lengkap Guru *</Label>
                <Input
                  id="newGuruNama"
                  value={newGuruNama}
                  onChange={(e) => {
                    const val = e.target.value;
                    setNewGuruNama(val);
                    if (!newGuruUsername || newGuruUsername.startsWith("guru_")) {
                      const clean = val
                        .toLowerCase()
                        .replace(/[^a-z0-9]/g, "")
                        .slice(0, 15);
                      if (clean) setNewGuruUsername(`guru_${clean}`);
                    }
                  }}
                  placeholder="Contoh: Ustadzah Fatimah, S.Pd"
                  required
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="newGuruUsername">Username Login *</Label>
                <Input
                  id="newGuruUsername"
                  value={newGuruUsername}
                  onChange={(e) => setNewGuruUsername(e.target.value)}
                  placeholder="Contoh: guru_fatimah"
                  required
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="newGuruPeran">Peran Guru *</Label>
                <SelectField
                  id="newGuruPeran"
                  value={newGuruPeran}
                  onChange={(e) =>
                    setNewGuruPeran(
                      e.target.value as "GURU_KELAS" | "GURU_BIDANG" | "TIM_KEAGAMAAN"
                    )
                  }
                >
                  <option value="GURU_KELAS">Guru Kelas (Bisa Jadi Wali Kelas)</option>
                  <option value="GURU_BIDANG">Guru Bidang (Guru Mata Pelajaran)</option>
                  <option value="TIM_KEAGAMAAN">Tim Keagamaan (Keagamaan &amp; Jadwal)</option>
                </SelectField>
                {newGuruPeran === "TIM_KEAGAMAAN" && (
                  <p className="text-[11px] text-slate-500">
                    Akun Tim Keagamaan mengelola modul Keagamaan &amp; dapat dipilih sebagai pengampu Jadwal Mapel (bukan Wali Kelas).
                  </p>
                )}
              </div>

              <div className="space-y-1">
                <Label htmlFor="newGuruKontak">Nomor HP / WhatsApp (Opsional)</Label>
                <Input
                  id="newGuruKontak"
                  value={newGuruKontak}
                  onChange={(e) => setNewGuruKontak(e.target.value)}
                  placeholder="0812xxxxxxxx"
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="newGuruPassword">Kata Sandi Awal</Label>
                <Input
                  id="newGuruPassword"
                  value={newGuruPassword}
                  onChange={(e) => setNewGuruPassword(e.target.value)}
                  required
                />
                <p className="text-xs text-slate-500">Default terisi: Password123!</p>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setOpenGuruModal(false)}
                  disabled={guruModalSubmitting}
                >
                  Batal
                </Button>
                <Button type="submit" size="sm" disabled={guruModalSubmitting}>
                  {guruModalSubmitting ? "Menyimpan..." : "Simpan & Pilih"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Edit Mata Pelajaran */}
      {openEditMapelModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-lg bg-white p-6 shadow-xl animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
                <Pencil className="h-4 w-4 text-blue-600" />
                Edit Mata Pelajaran
              </h3>
              <button
                type="button"
                onClick={() => setOpenEditMapelModal(false)}
                className="text-slate-400 hover:text-slate-600 rounded-md p-1 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {editMapelError && (
              <div className="mt-3">
                <Alert variant="error">{editMapelError}</Alert>
              </div>
            )}

            <form onSubmit={handleUpdateMapel} className="space-y-3.5 mt-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label htmlFor="editMapelKode">Kode Mapel *</Label>
                  <Input
                    id="editMapelKode"
                    value={editMapelKode}
                    onChange={(e) => setEditMapelKode(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="editMapelJenjang">Jenjang *</Label>
                  <SelectField
                    id="editMapelJenjang"
                    value={editMapelJenjang}
                    onChange={(e) => setEditMapelJenjang(e.target.value)}
                  >
                    {getEditJenjangOptions(editMapelJenjang).map((j) => (
                      <option key={j.id} value={j.kode}>
                        {j.nama} ({j.kode})
                      </option>
                    ))}
                  </SelectField>
                </div>
              </div>

              <div className="space-y-1">
                <Label htmlFor="editMapelNama">Nama Mata Pelajaran *</Label>
                <Input
                  id="editMapelNama"
                  value={editMapelNama}
                  onChange={(e) => setEditMapelNama(e.target.value)}
                  required
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setOpenEditMapelModal(false)}
                  disabled={editMapelSubmitting}
                >
                  Batal
                </Button>
                <Button type="submit" size="sm" disabled={editMapelSubmitting}>
                  {editMapelSubmitting ? "Menyimpan..." : "Simpan Perubahan"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Edit Kelas & Wali Kelas */}
      {openEditKelasModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-lg bg-white p-6 shadow-xl animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
                <Pencil className="h-4 w-4 text-blue-600" />
                Edit Kelas & Wali Kelas
              </h3>
              <button
                type="button"
                onClick={() => setOpenEditKelasModal(false)}
                className="text-slate-400 hover:text-slate-600 rounded-md p-1 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {editKelasError && (
              <div className="mt-3">
                <Alert variant="error">{editKelasError}</Alert>
              </div>
            )}

            <form onSubmit={handleUpdateKelas} className="space-y-3.5 mt-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label htmlFor="editKelasNama">Nama Kelas *</Label>
                  <Input
                    id="editKelasNama"
                    value={editKelasNama}
                    onChange={(e) => setEditKelasNama(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="editKelasJenjang">Jenjang *</Label>
                  <SelectField
                    id="editKelasJenjang"
                    value={editKelasJenjang}
                    onChange={(e) => setEditKelasJenjang(e.target.value)}
                  >
                    {getEditJenjangOptions(editKelasJenjang).map((j) => (
                      <option key={j.id} value={j.kode}>
                        {j.nama} ({j.kode})
                      </option>
                    ))}
                  </SelectField>
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <Label htmlFor="editKelasWaliId">Wali Kelas (Guru Kelas)</Label>
                  <button
                    type="button"
                    onClick={() => {
                      setGuruModalError(null);
                      setNewGuruPeran("GURU_KELAS");
                      setOpenGuruModal(true);
                    }}
                    className="text-xs text-blue-600 hover:text-blue-800 font-medium underline flex items-center gap-1"
                  >
                    <Plus className="h-3 w-3" />
                    Tambah Guru Baru
                  </button>
                </div>
                <SelectField
                  id="editKelasWaliId"
                  value={editKelasWaliId}
                  onChange={(e) => setEditKelasWaliId(e.target.value)}
                >
                  <option value="">-- Tanpa Wali Kelas (Kosongkan) --</option>
                  {waliOptions.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.nama}
                    </option>
                  ))}
                </SelectField>
                <p className="text-[11px] text-slate-500">
                  Pilih guru untuk mengganti wali kelas, atau pilih &quot;Tanpa Wali Kelas&quot; untuk melepas wali kelas.
                </p>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setOpenEditKelasModal(false)}
                  disabled={editKelasSubmitting}
                >
                  Batal
                </Button>
                <Button type="submit" size="sm" disabled={editKelasSubmitting}>
                  {editKelasSubmitting ? "Menyimpan..." : "Simpan Perubahan"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Edit Master Jenjang */}
      {openEditJenjangModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-lg bg-white p-6 shadow-xl animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
                <Pencil className="h-4 w-4 text-blue-600" />
                Edit Master Jenjang
              </h3>
              <button
                type="button"
                onClick={() => setOpenEditJenjangModal(false)}
                className="text-slate-400 hover:text-slate-600 rounded-md p-1 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {editJenjangError && (
              <div className="mt-3">
                <Alert variant="error">{editJenjangError}</Alert>
              </div>
            )}

            <form onSubmit={handleUpdateJenjang} className="space-y-3.5 mt-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label htmlFor="editJenjangKode">Kode *</Label>
                  <Input
                    id="editJenjangKode"
                    value={editJenjangKode}
                    onChange={(e) => setEditJenjangKode(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="editJenjangUrutan">Urutan *</Label>
                  <Input
                    id="editJenjangUrutan"
                    type="number"
                    min={0}
                    value={editJenjangUrutan}
                    onChange={(e) => setEditJenjangUrutan(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="space-y-1">
                <Label htmlFor="editJenjangNama">Nama / Label Tampil *</Label>
                <Input
                  id="editJenjangNama"
                  value={editJenjangNama}
                  onChange={(e) => setEditJenjangNama(e.target.value)}
                  required
                />
              </div>

              <p className="text-[11px] text-slate-500">
                Jika kode jenjang diubah, seluruh data Kelas, Mata Pelajaran, dan Bobot Nilai yang memakai kode tersebut akan ikut diperbarui otomatis.
              </p>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setOpenEditJenjangModal(false)}
                  disabled={editJenjangSubmitting}
                >
                  Batal
                </Button>
                <Button type="submit" size="sm" disabled={editJenjangSubmitting}>
                  {editJenjangSubmitting ? "Menyimpan..." : "Simpan Perubahan"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Konfirmasi Hapus Paksa Mata Pelajaran */}
      {forceDeleteMapel && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-lg bg-white p-6 shadow-xl animate-in fade-in zoom-in-95 duration-150 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-lg font-semibold text-red-700 flex items-center gap-2">
                <Trash2 className="h-4 w-4" />
                Hapus Paksa Mata Pelajaran
              </h3>
              <button
                type="button"
                onClick={() => setForceDeleteMapel(null)}
                className="text-slate-400 hover:text-slate-600 rounded-md p-1 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {forceDeleteError && <Alert variant="error">{forceDeleteError}</Alert>}

            <div className="rounded-md border border-red-200 bg-red-50 p-3 text-xs text-red-900 space-y-1.5">
              <p className="font-semibold">
                Mata pelajaran &quot;{forceDeleteMapel.nama}&quot; ({forceDeleteMapel.kode}) masih memiliki relasi aktif:
              </p>
              <ul className="list-disc pl-4 space-y-0.5">
                <li>Jadwal pelajaran: {forceDeleteMapel._count?.jadwal ?? 0}</li>
                <li>Tugas siswa: {forceDeleteMapel._count?.tugas ?? 0}</li>
                <li>Jurnal mengajar: {forceDeleteMapel._count?.jurnal ?? 0}</li>
                <li>
                  Data nilai siswa:{" "}
                  {(forceDeleteMapel._count?.nilaiFormatif ?? 0) +
                    (forceDeleteMapel._count?.nilaiSumatif ?? 0) +
                    (forceDeleteMapel._count?.nilaiSTS ?? 0) +
                    (forceDeleteMapel._count?.nilaiSAS ?? 0) +
                    (forceDeleteMapel._count?.nilaiMapel ?? 0)}
                </li>
              </ul>
              <p className="pt-1">
                Hapus paksa akan menghapus mata pelajaran ini <strong>beserta seluruh jadwal, tugas, jurnal, konfigurasi bobot, dan nilai siswa terkait secara permanen</strong>.
              </p>
            </div>

            <label className="flex items-start gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={forceDeleteConfirmed}
                onChange={(e) => setForceDeleteConfirmed(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-red-600 focus:ring-red-500"
              />
              <span>
                Saya mengerti risiko ini dan tetap ingin menghapus paksa mata pelajaran{" "}
                <strong>{forceDeleteMapel.nama}</strong> beserta seluruh data terkait.
              </span>
            </label>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setForceDeleteMapel(null)}
                disabled={forceDeleteSubmitting}
              >
                Batal
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={handleConfirmForceDeleteMapel}
                disabled={!forceDeleteConfirmed || forceDeleteSubmitting}
                className="bg-red-600 hover:bg-red-700 text-white"
              >
                {forceDeleteSubmitting ? "Menghapus Paksa..." : "Hapus Paksa Semua"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
