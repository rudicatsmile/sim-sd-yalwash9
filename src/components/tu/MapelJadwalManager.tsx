"use client";

import React, { useState } from "react";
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
}

interface MapelItem {
  id: string;
  kode: string;
  nama: string;
  jenjang: string;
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

export function MapelJadwalManager({
  initialTahun,
  initialKelas,
  initialMapel,
  initialJadwal,
  guruList,
  readOnly = false,
}: {
  initialTahun: TahunAjaranItem[];
  initialKelas: KelasItem[];
  initialMapel: MapelItem[];
  initialJadwal: JadwalItem[];
  guruList: GuruOption[];
  readOnly?: boolean;
}) {
  const [tahunList, setTahunList] = useState(initialTahun);
  const [kelasList, setKelasList] = useState(initialKelas);
  const [mapelList, setMapelList] = useState(initialMapel);
  const [jadwalList, setJadwalList] = useState(initialJadwal);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const activeTahun = tahunList.find((t) => t.isAktif) ?? tahunList[0];

  // Form Kelas
  const [kelasNama, setKelasNama] = useState("");
  const [kelasJenjang, setKelasJenjang] = useState("7");
  const [waliKelasId, setWaliKelasId] = useState("");

  // Form Mapel
  const [mapelKode, setMapelKode] = useState("");
  const [mapelNama, setMapelNama] = useState("");
  const [mapelJenjang, setMapelJenjang] = useState("7");

  // Form Jadwal
  const [jMapelId, setJMapelId] = useState(initialMapel[0]?.id ?? "");
  const [jKelasId, setJKelasId] = useState(initialKelas[0]?.id ?? "");
  const [jGuruId, setJGuruId] = useState(guruList[0]?.id ?? "");
  const [jHari, setJHari] = useState("SENIN");
  const [jMulai, setJMulai] = useState("07:30");
  const [jSelesai, setJSelesai] = useState("08:50");

  async function refreshAll() {
    const [rT, rK, rM, rJ] = await Promise.all([
      fetch("/api/tahun-ajaran").then((r) => r.json()),
      fetch("/api/kelas").then((r) => r.json()),
      fetch("/api/mapel").then((r) => r.json()),
      fetch("/api/jadwal").then((r) => r.json()),
    ]);
    if (rT.data) setTahunList(rT.data);
    if (rK.data) setKelasList(rK.data);
    if (rM.data) setMapelList(rM.data);
    if (rJ.data) setJadwalList(rJ.data);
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

  const waliOptions = guruList.filter((g) => g.peran === "GURU_KELAS");

  return (
    <div className="space-y-6">
      {readOnly && (
        <Alert variant="info">
          Mode Pantau Super Admin (Baca-Saja): menampilkan daftar kelas, mapel, dan jadwal.
        </Alert>
      )}
      {error && <Alert variant="error">{error}</Alert>}
      {success && <Alert variant="success">{success}</Alert>}

      {!readOnly && (
      <>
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
                    <option value="7">7</option>
                    <option value="8">8</option>
                    <option value="9">9</option>
                  </SelectField>
                </div>
              </div>
              <div className="space-y-1">
                <Label>Wali Kelas (Guru Kelas)</Label>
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
                    <option value="7">7</option>
                    <option value="8">8</option>
                    <option value="9">9</option>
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

      <Card>
        <CardHeader>
          <CardTitle>Tambah Jadwal Mapel Anti-Bentrok (FR-TU-02)</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreateJadwal} className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            <div className="space-y-1">
              <Label>Kelas</Label>
              <SelectField value={jKelasId} onChange={(e) => setJKelasId(e.target.value)}>
                {kelasList.map((k) => (
                  <option key={k.id} value={k.id}>
                    {k.nama}
                  </option>
                ))}
              </SelectField>
            </div>
            <div className="space-y-1">
              <Label>Mata Pelajaran</Label>
              <SelectField value={jMapelId} onChange={(e) => setJMapelId(e.target.value)}>
                {mapelList.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.nama} ({m.jenjang})
                  </option>
                ))}
              </SelectField>
            </div>
            <div className="space-y-1">
              <Label>Guru Pengampu</Label>
              <SelectField value={jGuruId} onChange={(e) => setJGuruId(e.target.value)}>
                {guruList.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.nama}
                  </option>
                ))}
              </SelectField>
            </div>
            <div className="space-y-1">
              <Label>Hari</Label>
              <SelectField value={jHari} onChange={(e) => setJHari(e.target.value)}>
                {["SENIN", "SELASA", "RABU", "KAMIS", "JUMAT", "SABTU"].map((h) => (
                  <option key={h} value={h}>
                    {h}
                  </option>
                ))}
              </SelectField>
            </div>
            <div className="space-y-1">
              <Label>Jam Mulai</Label>
              <Input type="time" value={jMulai} onChange={(e) => setJMulai(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Jam Selesai</Label>
              <Input type="time" value={jSelesai} onChange={(e) => setJSelesai(e.target.value)} />
            </div>
            <div className="sm:col-span-3 lg:col-span-6 flex justify-end">
              <Button type="submit" size="sm">
                Simpan Jadwal
              </Button>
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
    </div>
  );
}
