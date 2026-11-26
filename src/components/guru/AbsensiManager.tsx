"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SelectField } from "@/components/ui/select-field";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";

type StatusAbsensi = "HADIR" | "IZIN" | "SAKIT";

interface KelasOption {
  id: string;
  nama: string;
}

interface SiswaAbsensiRow {
  id: string;
  nis: string;
  nama: string;
}

export function AbsensiManager({
  kelasList,
  todayStr,
  readOnly = false,
}: {
  kelasList: KelasOption[];
  todayStr: string;
  readOnly?: boolean;
}) {
  const [kelasId, setKelasId] = useState(kelasList[0]?.id ?? "");
  const [tanggal, setTanggal] = useState(todayStr);
  const [siswaList, setSiswaList] = useState<SiswaAbsensiRow[]>([]);
  const [statusMap, setStatusMap] = useState<Record<string, StatusAbsensi>>({});
  const [catatanMap, setCatatanMap] = useState<Record<string, string>>({});
  const [rekap, setRekap] = useState({ HADIR: 0, IZIN: 0, SAKIT: 0, total: 0 });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!kelasId || !tanggal) return;
    setError(null);
    const res = await fetch(`/api/absensi?kelasId=${kelasId}&tanggal=${tanggal}`);
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(json.error || "Gagal memuat absensi.");
      return;
    }
    const students: SiswaAbsensiRow[] = json.data.siswaList ?? [];
    const records: Array<{ siswaId: string; status: StatusAbsensi; catatan: string | null }> =
      json.data.records ?? [];
    const recMap = new Map(records.map((r) => [r.siswaId, r]));

    const nextStatus: Record<string, StatusAbsensi> = {};
    const nextCatatan: Record<string, string> = {};
    for (const s of students) {
      const existing = recMap.get(s.id);
      nextStatus[s.id] = existing?.status ?? "HADIR";
      nextCatatan[s.id] = existing?.catatan ?? "";
    }
    setSiswaList(students);
    setStatusMap(nextStatus);
    setCatatanMap(nextCatatan);
    setRekap(json.data.rekap ?? { HADIR: 0, IZIN: 0, SAKIT: 0, total: 0 });
  }, [kelasId, tanggal]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function handleSaveBulk(e: React.FormEvent) {
    e.preventDefault();
    if (!kelasId || siswaList.length === 0) return;
    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      const items = siswaList.map((s) => ({
        siswaId: s.id,
        status: statusMap[s.id] ?? "HADIR",
        catatan: catatanMap[s.id]?.trim() || null,
      }));
      const res = await fetch("/api/absensi", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kelasId, tanggal, items }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json.error || "Gagal menyimpan absensi.");
        return;
      }
      setRekap(json.rekap);
      setSuccess(`Absensi tanggal ${tanggal} berhasil disimpan (${items.length} siswa).`);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      {readOnly && (
        <Alert variant="info">
          Mode Pantau Super Admin (Baca-Saja): menampilkan absensi harian tanpa hak ubah.
        </Alert>
      )}
      {error && <Alert variant="error">{error}</Alert>}
      {success && <Alert variant="success">{success}</Alert>}

      <Card>
        <CardHeader>
          <CardTitle>Filter Kelas & Tanggal (FR-GK-02)</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-3 items-end">
          <div className="space-y-1">
            <Label>Kelas Perwalian</Label>
            <SelectField value={kelasId} onChange={(e) => setKelasId(e.target.value)}>
              {kelasList.map((k) => (
                <option key={k.id} value={k.id}>
                  {k.nama}
                </option>
              ))}
            </SelectField>
          </div>
          <div className="space-y-1">
            <Label>Tanggal</Label>
            <Input type="date" value={tanggal} onChange={(e) => setTanggal(e.target.value)} />
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge variant="success">Hadir: {rekap.HADIR}</Badge>
            <Badge variant="warning">Izin: {rekap.IZIN}</Badge>
            <Badge variant="danger">Sakit: {rekap.SAKIT}</Badge>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Tabel Massal Absensi Siswa</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSaveBulk} className="space-y-4">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                    <th className="py-2 pr-3">NIS</th>
                    <th className="py-2 pr-3">Nama Siswa</th>
                    <th className="py-2 pr-3">Status</th>
                    <th className="py-2">Catatan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {siswaList.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-6 text-center text-slate-500">
                        Tidak ada siswa di kelas ini.
                      </td>
                    </tr>
                  ) : (
                    siswaList.map((s) => (
                      <tr key={s.id}>
                        <td className="py-2.5 pr-3 font-mono text-xs">{s.nis}</td>
                        <td className="py-2.5 pr-3 font-medium text-slate-900">{s.nama}</td>
                        <td className="py-2.5 pr-3">
                          <div className="flex flex-wrap gap-1">
                            {(["HADIR", "IZIN", "SAKIT"] as const).map((st) => {
                              const active = statusMap[s.id] === st;
                              return (
                                <button
                                  key={st}
                                  type="button"
                                  disabled={readOnly}
                                  onClick={() =>
                                    !readOnly && setStatusMap((prev) => ({ ...prev, [s.id]: st }))
                                  }
                                  className={`rounded-md px-2.5 py-1 text-xs font-medium border cursor-pointer ${
                                    active
                                      ? st === "HADIR"
                                        ? "bg-emerald-700 text-white border-emerald-700"
                                        : st === "IZIN"
                                          ? "bg-amber-600 text-white border-amber-600"
                                          : "bg-red-600 text-white border-red-600"
                                      : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"
                                  }`}
                                >
                                  {st}
                                </button>
                              );
                            })}
                          </div>
                        </td>
                        <td className="py-2.5">
                          <Input
                            disabled={readOnly}
                            placeholder="Opsional..."
                            value={catatanMap[s.id] ?? ""}
                            onChange={(e) =>
                              setCatatanMap((prev) => ({ ...prev, [s.id]: e.target.value }))
                            }
                          />
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            {!readOnly && siswaList.length > 0 && (
              <div className="flex justify-end">
                <Button type="submit" disabled={saving}>
                  {saving ? "Menyimpan..." : "Simpan Absensi Kelas"}
                </Button>
              </div>
            )}
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
