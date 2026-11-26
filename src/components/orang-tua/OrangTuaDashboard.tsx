"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SelectField } from "@/components/ui/select-field";
import { Badge } from "@/components/ui/badge";
import { Alert } from "@/components/ui/alert";

interface AnakOption {
  id: string;
  nis: string;
  nama: string;
  kelasNama: string;
  hubungan: string;
}

interface DashboardPayload {
  anakList: AnakOption[];
  siswa: { id: string; nis: string; nisn: string; nama: string; kelasNama: string };
  nilaiMapel: Array<{
    id: string;
    mapel: string;
    semester: string;
    rataFormatif: number | null;
    rataSumatifHarian: number | null;
    nilaiSTS: number | null;
    nilaiSAS: number | null;
    nilaiAkhir: number;
  }>;
  tahfiz: {
    setoranSaliha: Array<{
      id: string;
      tanggal: string;
      juz: number;
      surat: string;
      ayatMulai: number;
      ayatBerhenti: number;
      musyrifNama: string;
    }>;
    ujianSaliha: Array<{
      id: string;
      tanggal: string;
      juz: number;
      nilaiTotal: number;
      statusLulus: string;
    }>;
    pembelajaranTakhossus: Array<{
      id: string;
      tanggal: string;
      nilaiTotalPembelajaran: number;
    }>;
    ujianTakhossus: Array<{
      id: string;
      tanggal: string;
      nilaiTotal: number;
      statusLulus: string;
    }>;
  };
  tugas: Array<{
    id: string;
    judul: string;
    mapel: string;
    tenggat: string;
    instruksi: string;
    mediaKey: string | null;
    mediaName: string | null;
    isHariIni: boolean;
  }>;
  jurnal: Array<{
    id: string;
    tanggal: string;
    mapel: string;
    bab: string;
    kegiatan: string;
    kejadianLuarBiasa: string | null;
    isHariIni: boolean;
  }>;
  absensiRekap: { HADIR: number; IZIN: number; SAKIT: number; total: number };
  absensiTerbaru: Array<{ id: string; tanggal: string; status: string; catatan: string | null }>;
  totalTabungan: number;
  tabunganRiwayat: Array<{
    id: string;
    tanggal: string;
    nominal: number;
    ceklisKesesuaian: boolean;
    catatan: string | null;
  }>;
  pembayaranTervalidasi: Array<{
    id: string;
    jenis: string;
    periode: string;
    nominal: number;
    nominalTerbayar: number;
    status: string;
    tervalidasiPada: string | null;
  }>;
}

export function OrangTuaDashboard({
  initialAnak,
  initialData,
}: {
  initialAnak: AnakOption[];
  initialData: DashboardPayload | null;
}) {
  const [selectedSiswaId, setSelectedSiswaId] = useState(initialAnak[0]?.id ?? "");
  const [data, setData] = useState<DashboardPayload | null>(initialData);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadChildData = useCallback(async (siswaId: string) => {
    if (!siswaId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/orang-tua/dashboard?siswaId=${siswaId}`);
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json.error || "Gagal memuat data anak.");
        return;
      }
      setData(json.data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (selectedSiswaId && data && data.siswa.id !== selectedSiswaId) {
      void loadChildData(selectedSiswaId);
    }
  }, [selectedSiswaId, data, loadChildData]);

  if (initialAnak.length === 0 || !data) {
    return (
      <Alert variant="warning">
        Akun Anda belum terhubung dengan data siswa mana pun. Silakan hubungi TU Umum untuk menautkan akun ke putra/putri Anda.
      </Alert>
    );
  }

  return (
    <div className="space-y-6">
      {error && <Alert variant="error">{error}</Alert>}

      <Card>
        <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between py-4">
          <div>
            <p className="text-xs uppercase tracking-wide text-slate-500 font-semibold">
              Mode Pemantauan (Baca-Saja)
            </p>
            <h2 className="text-lg font-bold text-slate-900">
              {data.siswa.nama} • Kelas {data.siswa.kelasNama}
            </h2>
            <p className="text-xs text-slate-500">
              NIS: {data.siswa.nis} • NISN: {data.siswa.nisn}
            </p>
          </div>

          {initialAnak.length > 1 && (
            <div className="w-full sm:w-64 space-y-1">
              <label className="text-xs font-medium text-slate-600" htmlFor="pilih-anak">
                Pilih Anak
              </label>
              <SelectField
                id="pilih-anak"
                value={selectedSiswaId}
                onChange={(e) => setSelectedSiswaId(e.target.value)}
                disabled={loading}
              >
                {initialAnak.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.nama} ({a.kelasNama})
                  </option>
                ))}
              </SelectField>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Kartu Ringkas */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Kehadiran (FR-OT-04)</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex flex-wrap gap-2">
              <Badge variant="success">Hadir: {data.absensiRekap.HADIR}</Badge>
              <Badge variant="warning">Izin: {data.absensiRekap.IZIN}</Badge>
              <Badge variant="danger">Sakit: {data.absensiRekap.SAKIT}</Badge>
            </div>
            <div className="space-y-1.5 text-xs">
              {data.absensiTerbaru.length === 0 ? (
                <p className="text-slate-500">Belum ada catatan kehadiran.</p>
              ) : (
                data.absensiTerbaru.slice(0, 5).map((a) => (
                  <div key={a.id} className="flex justify-between border-b border-slate-100 pb-1">
                    <span className="font-mono">{a.tanggal}</span>
                    <span className="font-semibold">{a.status}</span>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Tabungan Siswa</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-2xl font-bold text-emerald-700">
              Rp {data.totalTabungan.toLocaleString("id-ID")}
            </p>
            <div className="space-y-1.5 text-xs max-h-36 overflow-auto">
              {data.tabunganRiwayat.length === 0 ? (
                <p className="text-slate-500">Belum ada riwayat tabungan.</p>
              ) : (
                data.tabunganRiwayat.map((t) => (
                  <div key={t.id} className="flex items-center justify-between border-b border-slate-100 pb-1">
                    <span>{t.tanggal}</span>
                    <span className="font-semibold">
                      Rp {t.nominal.toLocaleString("id-ID")}{" "}
                      {t.ceklisKesesuaian ? "✓" : ""}
                    </span>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Pembayaran Tervalidasi</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs">
            {data.pembayaranTervalidasi.length === 0 ? (
              <p className="text-slate-500">Belum ada pembayaran tervalidasi TU Keuangan.</p>
            ) : (
              data.pembayaranTervalidasi.map((p) => (
                <div key={p.id} className="rounded border border-slate-200 p-2 space-y-0.5">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-900">
                      {p.jenis} ({p.periode})
                    </span>
                    <Badge variant="success">TERVALIDASI</Badge>
                  </div>
                  <p className="text-slate-600">
                    Terbayar: Rp {p.nominalTerbayar.toLocaleString("id-ID")} / Rp{" "}
                    {p.nominal.toLocaleString("id-ID")}
                  </p>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Nilai Mapel & Tahfiz */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Nilai Mata Pelajaran</CardTitle>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b text-slate-500 uppercase">
                  <th className="py-2 pr-2">Mapel</th>
                  <th className="py-2 pr-2">F</th>
                  <th className="py-2 pr-2">SH</th>
                  <th className="py-2 pr-2">STS</th>
                  <th className="py-2 pr-2">SAS</th>
                  <th className="py-2">Akhir</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.nilaiMapel.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-4 text-center text-slate-500">
                      Belum ada nilai mapel tersimpan.
                    </td>
                  </tr>
                ) : (
                  data.nilaiMapel.map((n) => (
                    <tr key={n.id}>
                      <td className="py-2 pr-2 font-medium text-slate-900">{n.mapel}</td>
                      <td className="py-2 pr-2">{n.rataFormatif ?? "-"}</td>
                      <td className="py-2 pr-2">{n.rataSumatifHarian ?? "-"}</td>
                      <td className="py-2 pr-2">{n.nilaiSTS ?? "-"}</td>
                      <td className="py-2 pr-2">{n.nilaiSAS ?? "-"}</td>
                      <td className="py-2">
                        <Badge>{n.nilaiAkhir}</Badge>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Progres Hafalan & Tahfiz</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <div className="space-y-1.5">
              <p className="font-semibold text-slate-700">Setoran Saliha Terbaru</p>
              {data.tahfiz.setoranSaliha.length === 0 ? (
                <p className="text-slate-500">Belum ada setoran Saliha.</p>
              ) : (
                data.tahfiz.setoranSaliha.slice(0, 5).map((s) => (
                  <div key={s.id} className="flex justify-between border-b border-slate-100 pb-1">
                    <span>
                      {s.tanggal} • Juz {s.juz} {s.surat} ({s.ayatMulai}-{s.ayatBerhenti})
                    </span>
                    <span className="text-slate-500">{s.musyrifNama}</span>
                  </div>
                ))
              )}
            </div>

            {data.tahfiz.ujianSaliha.length > 0 && (
              <div className="space-y-1">
                <p className="font-semibold text-slate-700">Ujian Saliha</p>
                {data.tahfiz.ujianSaliha.slice(0, 3).map((u) => (
                  <div key={u.id} className="flex items-center justify-between">
                    <span>
                      {u.tanggal} • Juz {u.juz} (Nilai: {u.nilaiTotal})
                    </span>
                    <Badge variant={u.statusLulus === "LULUS" ? "success" : "danger"}>
                      {u.statusLulus}
                    </Badge>
                  </div>
                ))}
              </div>
            )}

            {data.tahfiz.ujianTakhossus.length > 0 && (
              <div className="space-y-1">
                <p className="font-semibold text-slate-700">Ujian Takhossus</p>
                {data.tahfiz.ujianTakhossus.slice(0, 3).map((u) => (
                  <div key={u.id} className="flex items-center justify-between">
                    <span>
                      {u.tanggal} (Nilai: {u.nilaiTotal})
                    </span>
                    <Badge variant={u.statusLulus === "LULUS" ? "success" : "danger"}>
                      {u.statusLulus}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Tugas & Jurnal */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Tugas Kelas</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs">
            {data.tugas.length === 0 ? (
              <p className="text-slate-500">Belum ada tugas untuk kelas ini.</p>
            ) : (
              data.tugas.map((t) => (
                <div key={t.id} className="rounded border border-slate-200 p-2.5 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-900">{t.judul}</span>
                    <Badge variant={t.isHariIni ? "default" : "secondary"}>
                      {t.isHariIni ? "Hari Ini" : t.mapel}
                    </Badge>
                  </div>
                  <p className="text-slate-600">{t.instruksi}</p>
                  <div className="flex justify-between text-slate-500">
                    <span>Tenggat: {new Date(t.tenggat).toLocaleString("id-ID")}</span>
                    {t.mediaKey && (
                      <a
                        href={`/api/files/${t.mediaKey}`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-emerald-700 font-medium hover:underline"
                      >
                        {t.mediaName || "Unduh Lampiran"}
                      </a>
                    )}
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Jurnal Belajar Kelas</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs">
            {data.jurnal.length === 0 ? (
              <p className="text-slate-500">Belum ada jurnal mengajar.</p>
            ) : (
              data.jurnal.map((j) => (
                <div key={j.id} className="rounded border border-slate-200 p-2.5 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-900">
                      {j.mapel} — {j.bab}
                    </span>
                    <Badge variant={j.isHariIni ? "default" : "secondary"}>
                      {j.isHariIni ? "Hari Ini" : j.tanggal}
                    </Badge>
                  </div>
                  <p className="text-slate-600">{j.kegiatan}</p>
                  {j.kejadianLuarBiasa && (
                    <p className="text-amber-800 bg-amber-50 rounded px-2 py-1">
                      Catatan: {j.kejadianLuarBiasa}
                    </p>
                  )}
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
