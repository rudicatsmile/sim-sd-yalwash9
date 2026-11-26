"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SelectField } from "@/components/ui/select-field";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";

interface PairOption {
  kelasId: string;
  kelasNama: string;
  mapelId: string;
  mapelNama: string;
  nilaiTerkunci: boolean;
}

interface SiswaRow {
  id: string;
  nis: string;
  nama: string;
}

interface RekapRow {
  id: string;
  rataFormatif: number | null;
  rataSumatifHarian: number | null;
  nilaiSTS: number | null;
  nilaiSAS: number | null;
  nilaiAkhir: number;
  siswa: { id: string; nis: string; nama: string };
}

type JenisPenilaian = "FORMATIF" | "SUMATIF";
type SubSumatif = "SUMATIF_HARIAN" | "STS" | "SAS";

export function PenilaianManager({
  allowedPairs,
  todayStr,
  readOnly = false,
}: {
  allowedPairs: PairOption[];
  todayStr: string;
  readOnly?: boolean;
}) {
  const [pairIdx, setPairIdx] = useState("0");
  const [jenis, setJenis] = useState<JenisPenilaian>("FORMATIF");
  const [subSumatif, setSubSumatif] = useState<SubSumatif>("SUMATIF_HARIAN");

  const [tanggal, setTanggal] = useState(todayStr);
  const [bab, setBab] = useState("");
  const [subbab, setSubbab] = useState("");

  const [siswaList, setSiswaList] = useState<SiswaRow[]>([]);
  const [nilaiMap, setNilaiMap] = useState<Record<string, string>>({});
  const [rekapList, setRekapList] = useState<RekapRow[]>([]);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const selectedPair = allowedPairs[Number(pairIdx)];

  const loadData = useCallback(async () => {
    if (!selectedPair) return;
    setError(null);
    const { kelasId, mapelId } = selectedPair;
    const [rF, rSts, rRekap] = await Promise.all([
      fetch(`/api/nilai/formatif?kelasId=${kelasId}&mapelId=${mapelId}`).then((r) => r.json()),
      fetch(`/api/nilai/sts-sas?kelasId=${kelasId}&mapelId=${mapelId}`).then((r) => r.json()),
      fetch(`/api/nilai/rekap?kelasId=${kelasId}&mapelId=${mapelId}`).then((r) => r.json()),
    ]);

    const students: SiswaRow[] = rF.data?.siswaList ?? [];
    setSiswaList(students);
    setRekapList(rRekap.data ?? []);

    const nextMap: Record<string, string> = {};
    if (jenis === "SUMATIF" && (subSumatif === "STS" || subSumatif === "SAS")) {
      const source: Array<{ siswaId: string; nilai: number }> =
        subSumatif === "STS" ? rSts.data?.sts ?? [] : rSts.data?.sas ?? [];
      const existing = new Map(source.map((s) => [s.siswaId, String(s.nilai)]));
      for (const s of students) nextMap[s.id] = existing.get(s.id) ?? "";
    } else {
      for (const s of students) nextMap[s.id] = "";
    }
    setNilaiMap(nextMap);
  }, [selectedPair, jenis, subSumatif]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedPair) return;
    setError(null);
    setSuccess(null);

    const items = siswaList
      .filter((s) => (nilaiMap[s.id] ?? "").trim() !== "")
      .map((s) => ({
        siswaId: s.id,
        nilai: Number(nilaiMap[s.id]),
      }));

    if (items.length === 0) {
      setError("Isi nilai untuk minimal satu siswa.");
      return;
    }

    for (const item of items) {
      if (Number.isNaN(item.nilai) || item.nilai < 0 || item.nilai > 100) {
        setError("Setiap nilai harus berupa angka antara 0 sampai 100.");
        return;
      }
    }

    setSubmitting(true);
    try {
      let url = "/api/nilai/formatif";
      let payload: Record<string, unknown> = {
        kelasId: selectedPair.kelasId,
        mapelId: selectedPair.mapelId,
        items,
      };

      if (jenis === "FORMATIF") {
        url = "/api/nilai/formatif";
        payload = { ...payload, tanggal, bab, subbab };
      } else if (subSumatif === "SUMATIF_HARIAN") {
        url = "/api/nilai/sumatif-harian";
        payload = { ...payload, tanggal, bab };
      } else {
        url = "/api/nilai/sts-sas";
        payload = { ...payload, jenis: subSumatif };
      }

      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json.error || "Gagal menyimpan nilai.");
        return;
      }
      setSuccess(
        `Nilai berhasil disimpan untuk ${items.length} siswa dan rekap nilai mapel dihitung ulang otomatis.`
      );
      await loadData();
    } finally {
      setSubmitting(false);
    }
  }

  if (allowedPairs.length === 0) {
    return (
      <Alert variant="warning">
        Belum ada kelas dan mata pelajaran yang ditugaskan kepada Anda. Hubungi TU Umum.
      </Alert>
    );
  }

  return (
    <div className="space-y-6">
      {readOnly && (
        <Alert variant="info">
          Mode Pantau Super Admin (Baca-Saja): menampilkan rekap penilaian seluruh mapel dan kelas.
        </Alert>
      )}
      {error && <Alert variant="error">{error}</Alert>}
      {success && <Alert variant="success">{success}</Alert>}
      {selectedPair?.nilaiTerkunci && (
        <Alert variant="warning">
          Semester untuk kelas ini sudah dikunci oleh Admin TU. Data nilai bersifat baca-saja.
        </Alert>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Pilih Kelas, Mapel & Jenis Nilai (FR-GB-03)</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="space-y-1">
            <Label>Kelas & Mata Pelajaran</Label>
            <SelectField value={pairIdx} onChange={(e) => setPairIdx(e.target.value)}>
              {allowedPairs.map((p, idx) => (
                <option key={`${p.kelasId}:${p.mapelId}`} value={String(idx)}>
                  Kelas {p.kelasNama} — {p.mapelNama}
                </option>
              ))}
            </SelectField>
          </div>

          <div className="space-y-1">
            <Label>Jenis Penilaian</Label>
            <div className="flex gap-2">
              <Button
                type="button"
                variant={jenis === "FORMATIF" ? "default" : "outline"}
                size="sm"
                onClick={() => setJenis("FORMATIF")}
              >
                Formatif
              </Button>
              <Button
                type="button"
                variant={jenis === "SUMATIF" ? "default" : "outline"}
                size="sm"
                onClick={() => setJenis("SUMATIF")}
              >
                Sumatif
              </Button>
            </div>
          </div>

          {jenis === "SUMATIF" && (
            <div className="space-y-1">
              <Label>Komponen Sumatif</Label>
              <SelectField
                value={subSumatif}
                onChange={(e) => setSubSumatif(e.target.value as SubSumatif)}
              >
                <option value="SUMATIF_HARIAN">Sumatif Harian</option>
                <option value="STS">STS (Sumatif Tengah Semester)</option>
                <option value="SAS">SAS (Sumatif Akhir Semester)</option>
              </SelectField>
            </div>
          )}
        </CardContent>
      </Card>

      {!readOnly && (
      <Card>
        <CardHeader>
          <CardTitle>
            Input Nilai Massal Per Kelas (
            {jenis === "FORMATIF" ? "Formatif Harian" : subSumatif.replace("_", " ")})
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {(jenis === "FORMATIF" || subSumatif === "SUMATIF_HARIAN") && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="space-y-1">
                  <Label>Tanggal *</Label>
                  <Input
                    type="date"
                    value={tanggal}
                    onChange={(e) => setTanggal(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1">
                  <Label>Bab *</Label>
                  <Input
                    value={bab}
                    onChange={(e) => setBab(e.target.value)}
                    placeholder="Contoh: Bab 1"
                    required
                  />
                </div>
                {jenis === "FORMATIF" && (
                  <div className="space-y-1">
                    <Label>Subbab *</Label>
                    <Input
                      value={subbab}
                      onChange={(e) => setSubbab(e.target.value)}
                      placeholder="Contoh: Operasi Penjumlahan"
                      required
                    />
                  </div>
                )}
              </div>
            )}

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                    <th className="py-2 pr-3">NIS</th>
                    <th className="py-2 pr-3">Nama Siswa</th>
                    <th className="py-2 w-40">Nilai (0 - 100)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {siswaList.map((s) => (
                    <tr key={s.id}>
                      <td className="py-2 pr-3 font-mono text-xs">{s.nis}</td>
                      <td className="py-2 pr-3 font-medium">{s.nama}</td>
                      <td className="py-2">
                        <Input
                          type="number"
                          min={0}
                          max={100}
                          step="0.01"
                          placeholder="0 - 100"
                          value={nilaiMap[s.id] ?? ""}
                          onChange={(e) =>
                            setNilaiMap((prev) => ({ ...prev, [s.id]: e.target.value }))
                          }
                          disabled={selectedPair?.nilaiTerkunci}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex justify-end">
              <Button type="submit" disabled={submitting || selectedPair?.nilaiTerkunci}>
                {submitting ? "Menyimpan..." : "Simpan Nilai & Hitung Rekap"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Rekap Nilai Mata Pelajaran Otomatis (FR-NL-04)</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <th className="py-2 pr-3">Siswa</th>
                  <th className="py-2 pr-3">Rata Formatif</th>
                  <th className="py-2 pr-3">Rata Sumatif</th>
                  <th className="py-2 pr-3">STS</th>
                  <th className="py-2 pr-3">SAS</th>
                  <th className="py-2">Nilai Akhir</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rekapList.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-5 text-center text-slate-500">
                      Belum ada nilai yang masuk untuk rekap mapel ini.
                    </td>
                  </tr>
                ) : (
                  rekapList.map((r) => (
                    <tr key={r.id}>
                      <td className="py-2.5 pr-3 font-medium">{r.siswa.nama}</td>
                      <td className="py-2.5 pr-3">{r.rataFormatif ?? "-"}</td>
                      <td className="py-2.5 pr-3">{r.rataSumatifHarian ?? "-"}</td>
                      <td className="py-2.5 pr-3">{r.nilaiSTS ?? "-"}</td>
                      <td className="py-2.5 pr-3">{r.nilaiSAS ?? "-"}</td>
                      <td className="py-2.5">
                        <Badge variant="default">{r.nilaiAkhir}</Badge>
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
