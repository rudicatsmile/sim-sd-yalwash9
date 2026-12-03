"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SelectField } from "@/components/ui/select-field";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";

interface TahunItem {
  id: string;
  nama: string;
  semester: string;
  isAktif: boolean;
  nilaiTerkunci: boolean;
}

interface MapelOption {
  id: string;
  kode: string;
  nama: string;
  jenjang: string;
}

interface BobotRow {
  id: string;
  jenjang: string | null;
  mapelId: string | null;
  bobotFormatif: number;
  bobotSumatifHarian: number;
  bobotSTS: number;
  bobotSAS: number;
  modeKomponenKosong: "ABAIKAN_DAN_RENORMALISASI" | "HITUNG_NOL";
  tahunAjaran: { nama: string; semester: string; nilaiTerkunci: boolean };
  mapel: { nama: string; jenjang: string } | null;
}

interface JenjangOption {
  id: string;
  kode: string;
  nama: string;
  urutan: number;
  isAktif: boolean;
}

export function BobotNilaiManager({
  initialTahun,
  mapelList,
  initialConfigs,
  jenjangList,
}: {
  initialTahun: TahunItem[];
  mapelList: MapelOption[];
  initialConfigs: BobotRow[];
  jenjangList: JenjangOption[];
}) {
  const [tahunList, setTahunList] = useState(initialTahun);
  const [configs, setConfigs] = useState(initialConfigs);
  const activeJenjangs = jenjangList.filter((j) => j.isAktif);
  const jenjangNameMap = new Map(jenjangList.map((j) => [j.kode, j.nama]));

  const [tahunAjaranId, setTahunAjaranId] = useState(
    initialTahun.find((t) => t.isAktif)?.id ?? initialTahun[0]?.id ?? ""
  );
  const [jenjang, setJenjang] = useState("");
  const [mapelId, setMapelId] = useState("");
  const [bobotFormatif, setBobotFormatif] = useState("25");
  const [bobotSumatifHarian, setBobotSumatifHarian] = useState("25");
  const [bobotSTS, setBobotSTS] = useState("25");
  const [bobotSAS, setBobotSAS] = useState("25");
  const [modeKomponenKosong, setModeKomponenKosong] = useState<
    "ABAIKAN_DAN_RENORMALISASI" | "HITUNG_NOL"
  >("ABAIKAN_DAN_RENORMALISASI");

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const totalBobot =
    Number(bobotFormatif || 0) +
    Number(bobotSumatifHarian || 0) +
    Number(bobotSTS || 0) +
    Number(bobotSAS || 0);

  async function refresh() {
    const [rC, rT] = await Promise.all([
      fetch("/api/konfigurasi/bobot-nilai").then((r) => r.json()),
      fetch("/api/tahun-ajaran").then((r) => r.json()),
    ]);
    if (rC.data) setConfigs(rC.data);
    if (rT.data) setTahunList(rT.data);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    if (totalBobot !== 100) {
      setError(`Total bobot saat ini ${totalBobot}%. Harus tepat 100%.`);
      return;
    }

    const res = await fetch("/api/konfigurasi/bobot-nilai", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        tahunAjaranId,
        jenjang: jenjang || null,
        mapelId: mapelId || null,
        bobotFormatif: Number(bobotFormatif),
        bobotSumatifHarian: Number(bobotSumatifHarian),
        bobotSTS: Number(bobotSTS),
        bobotSAS: Number(bobotSAS),
        modeKomponenKosong,
      }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(json.error || "Gagal menyimpan konfigurasi bobot.");
      return;
    }
    setSuccess(
      `Konfigurasi bobot disimpan. ${json.recalculatedCount ?? 0} rekap nilai periode terbuka dihitung ulang.`
    );
    await refresh();
  }

  async function handleToggleKunci(t: TahunItem) {
    const actionLabel = t.nilaiTerkunci ? "membuka kunci" : "mengunci";
    if (!window.confirm(`Yakin ingin ${actionLabel} nilai semester ${t.nama} (${t.semester})?`)) {
      return;
    }
    setError(null);
    setSuccess(null);
    const res = await fetch(`/api/tahun-ajaran/${t.id}/kunci-nilai`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nilaiTerkunci: !t.nilaiTerkunci }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(json.error || "Gagal mengubah status kunci nilai.");
      return;
    }
    setSuccess(
      `Nilai semester ${t.nama} (${t.semester}) kini ${
        json.data.nilaiTerkunci ? "TERKUNCI" : "TERBUKA"
      }.`
    );
    await refresh();
  }

  return (
    <div className="space-y-6">
      {error && <Alert variant="error">{error}</Alert>}
      {success && <Alert variant="success">{success}</Alert>}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Konfigurasi Bobot Penilaian (FR-NL-05)</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSave} className="space-y-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="space-y-1">
                  <Label>Tahun Ajaran</Label>
                  <SelectField
                    value={tahunAjaranId}
                    onChange={(e) => setTahunAjaranId(e.target.value)}
                  >
                    {tahunList.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.nama} ({t.semester})
                      </option>
                    ))}
                  </SelectField>
                </div>

                <div className="space-y-1">
                  <Label>Jenjang (Opsional)</Label>
                  <SelectField value={jenjang} onChange={(e) => setJenjang(e.target.value)}>
                    <option value="">Semua Jenjang</option>
                    {activeJenjangs.map((j) => (
                      <option key={j.id} value={j.kode}>
                        {j.nama} ({j.kode})
                      </option>
                    ))}
                  </SelectField>
                </div>

                <div className="space-y-1">
                  <Label>Mapel Spesifik (Opsional)</Label>
                  <SelectField value={mapelId} onChange={(e) => setMapelId(e.target.value)}>
                    <option value="">Semua Mapel</option>
                    {mapelList.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.nama} ({m.jenjang})
                      </option>
                    ))}
                  </SelectField>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="space-y-1">
                  <Label>Formatif (%)</Label>
                  <Input
                    type="number"
                    min={0}
                    max={100}
                    value={bobotFormatif}
                    onChange={(e) => setBobotFormatif(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label>Sumatif (%)</Label>
                  <Input
                    type="number"
                    min={0}
                    max={100}
                    value={bobotSumatifHarian}
                    onChange={(e) => setBobotSumatifHarian(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label>STS (%)</Label>
                  <Input
                    type="number"
                    min={0}
                    max={100}
                    value={bobotSTS}
                    onChange={(e) => setBobotSTS(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label>SAS (%)</Label>
                  <Input
                    type="number"
                    min={0}
                    max={100}
                    value={bobotSAS}
                    onChange={(e) => setBobotSAS(e.target.value)}
                  />
                </div>
              </div>

              <div className="flex items-center justify-between text-xs">
                <span className={totalBobot === 100 ? "text-emerald-700 font-semibold" : "text-red-600 font-semibold"}>
                  Total Bobot: {totalBobot}% (wajib 100%)
                </span>
              </div>

              <div className="space-y-1">
                <Label>Penanganan Komponen Kosong</Label>
                <SelectField
                  value={modeKomponenKosong}
                  onChange={(e) =>
                    setModeKomponenKosong(
                      e.target.value as "ABAIKAN_DAN_RENORMALISASI" | "HITUNG_NOL"
                    )
                  }
                >
                  <option value="ABAIKAN_DAN_RENORMALISASI">
                    Abaikan komponen kosong & renormalisasi bobot terisi (Default)
                  </option>
                  <option value="HITUNG_NOL">Hitung komponen kosong sebagai 0</option>
                </SelectField>
              </div>

              <Button type="submit" size="sm">
                Simpan Konfigurasi Bobot
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Kunci Nilai Akhir Semester (FR-NL-05)</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-xs text-slate-600">
              Nilai semester yang dikunci tidak dapat diubah oleh guru dan tidak terpengaruh oleh perubahan konfigurasi bobot baru.
            </p>
            {tahunList.map((t) => (
              <div
                key={t.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 p-3"
              >
                <div>
                  <p className="font-semibold text-sm text-slate-900">
                    {t.nama} ({t.semester})
                  </p>
                  <Badge variant={t.nilaiTerkunci ? "danger" : "success"}>
                    {t.nilaiTerkunci ? "TERKUNCI" : "TERBUKA"}
                  </Badge>
                </div>
                <Button
                  size="sm"
                  variant={t.nilaiTerkunci ? "outline" : "destructive"}
                  onClick={() => handleToggleKunci(t)}
                >
                  {t.nilaiTerkunci ? "Buka Kunci" : "Kunci Nilai"}
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Daftar Konfigurasi Bobot Aktif ({configs.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <th className="py-2 pr-3">Semester</th>
                  <th className="py-2 pr-3">Cakupan</th>
                  <th className="py-2 pr-3">F / SH / STS / SAS</th>
                  <th className="py-2">Mode Kosong</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {configs.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-4 text-center text-slate-500">
                      Menggunakan bobot default sistem (25% / 25% / 25% / 25%).
                    </td>
                  </tr>
                ) : (
                  configs.map((c) => (
                    <tr key={c.id}>
                      <td className="py-2.5 pr-3">
                        {c.tahunAjaran.nama} ({c.tahunAjaran.semester})
                      </td>
                      <td className="py-2.5 pr-3">
                        {c.mapel
                          ? `Mapel: ${c.mapel.nama}`
                          : c.jenjang
                            ? (jenjangNameMap.get(c.jenjang) ?? `Jenjang ${c.jenjang}`)
                            : "Global Default"}
                      </td>
                      <td className="py-2.5 pr-3 font-mono text-xs">
                        {c.bobotFormatif}% / {c.bobotSumatifHarian}% / {c.bobotSTS}% / {c.bobotSAS}%
                      </td>
                      <td className="py-2.5 text-xs">{c.modeKomponenKosong}</td>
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
