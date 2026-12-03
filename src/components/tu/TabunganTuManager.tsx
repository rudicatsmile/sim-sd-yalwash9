"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";

interface TabunganTuRow {
  id: string;
  tanggal: string;
  nominal: number;
  ceklisKesesuaian: boolean;
  catatan: string | null;
  siswa: { id: string; nis: string; nama: string; kelas: { nama: string } | null };
  dicatatOleh: { nama: string };
  divalidasiOleh: { nama: string } | null;
}

interface AuditItem {
  id: string;
  aksi: string;
  entitasId: string;
  nilaiSebelum: unknown;
  nilaiSesudah: unknown;
  waktu: string;
  user: { nama: string } | null;
}

export function TabunganTuManager({
  initialRecords,
  initialAudits,
  readOnly = false,
}: {
  initialRecords: TabunganTuRow[];
  initialAudits: AuditItem[];
  readOnly?: boolean;
}) {
  const [records, setRecords] = useState(initialRecords);
  const [audits, setAudits] = useState(initialAudits);
  const [editingNominal, setEditingNominal] = useState<Record<string, string>>(
    Object.fromEntries(initialRecords.map((r) => [r.id, String(r.nominal)]))
  );
  const [editingCeklis, setEditingCeklis] = useState<Record<string, boolean>>(
    Object.fromEntries(initialRecords.map((r) => [r.id, r.ceklisKesesuaian]))
  );
  const [editingCatatan, setEditingCatatan] = useState<Record<string, string>>(
    Object.fromEntries(initialRecords.map((r) => [r.id, r.catatan ?? ""]))
  );
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function handleSave(row: TabunganTuRow) {
    if (
      !window.confirm(
        `Simpan perubahan tabungan untuk ${row.siswa.nama}? Perubahan akan tercatat pada jejak audit.`
      )
    ) {
      return;
    }
    setError(null);
    setSuccess(null);
    const res = await fetch(`/api/tabungan/${row.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        nominal: Number(editingNominal[row.id]),
        ceklisKesesuaian: editingCeklis[row.id] ?? false,
        catatan: editingCatatan[row.id] ?? "",
      }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(json.error || "Gagal memperbarui tabungan.");
      return;
    }
    setSuccess(`Tabungan ${row.siswa.nama} berhasil diperbarui dan dicatat ke AuditLog.`);
    const refreshed = await fetch("/api/tabungan").then((r) => r.json());
    if (refreshed.data) {
      setRecords(
        refreshed.data.map((r: TabunganTuRow) => ({
          ...r,
          tanggal: String(r.tanggal).slice(0, 10),
        }))
      );
    }
    setAudits((prev) => [
      {
        id: `local-${Date.now()}`,
        aksi: "UPDATE",
        entitasId: row.id,
        nilaiSebelum: { nominal: row.nominal, ceklisKesesuaian: row.ceklisKesesuaian },
        nilaiSesudah: {
          nominal: Number(editingNominal[row.id]),
          ceklisKesesuaian: editingCeklis[row.id],
        },
        waktu: new Date().toISOString(),
        user: { nama: "TU Keuangan (Baru saja)" },
      },
      ...prev,
    ]);
  }

  return (
    <div className="space-y-6">
      {readOnly && (
        <Alert variant="info">
          Mode Pantau Super Admin (Baca-Saja): menampilkan daftar tabungan dan jejak auditnya.
        </Alert>
      )}
      {error && <Alert variant="error">{error}</Alert>}
      {success && <Alert variant="success">{success}</Alert>}

      <Card>
        <CardHeader>
          <CardTitle>Daftar Tabungan Siswa (FR-TU-03)</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <th className="py-2 pr-3">Tanggal</th>
                  <th className="py-2 pr-3">Siswa</th>
                  <th className="py-2 pr-3">Nominal (Rp)</th>
                  <th className="py-2 pr-3">Ceklis Kesesuaian</th>
                  <th className="py-2 pr-3">Catatan</th>
                  <th className="py-2">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {records.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-6 text-center text-slate-500">
                      Belum ada catatan tabungan.
                    </td>
                  </tr>
                ) : (
                  records.map((r) => (
                    <tr key={r.id}>
                      <td className="py-2.5 pr-3 font-mono text-xs">{r.tanggal}</td>
                      <td className="py-2.5 pr-3">
                        <p className="font-medium text-slate-900">{r.siswa.nama}</p>
                        <p className="text-xs text-slate-500">
                          Kelas {r.siswa.kelas?.nama ?? "-"} • Input: {r.dicatatOleh.nama}
                        </p>
                      </td>
                      <td className="py-2.5 pr-3 w-36">
                        <Input
                          type="number"
                          min={1}
                          disabled={readOnly}
                          value={editingNominal[r.id] ?? String(r.nominal)}
                          onChange={(e) =>
                            setEditingNominal((prev) => ({ ...prev, [r.id]: e.target.value }))
                          }
                        />
                      </td>
                      <td className="py-2.5 pr-3">
                        <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                          <input
                            type="checkbox"
                            disabled={readOnly}
                            checked={editingCeklis[r.id] ?? false}
                            onChange={(e) =>
                              setEditingCeklis((prev) => ({
                                ...prev,
                                [r.id]: e.target.checked,
                              }))
                            }
                          />
                          <Badge variant={r.ceklisKesesuaian ? "success" : "warning"}>
                            {r.ceklisKesesuaian ? "Sesuai" : "Belum"}
                          </Badge>
                        </label>
                      </td>
                      <td className="py-2.5 pr-3">
                        <Input
                          disabled={readOnly}
                          value={editingCatatan[r.id] ?? ""}
                          onChange={(e) =>
                            setEditingCatatan((prev) => ({ ...prev, [r.id]: e.target.value }))
                          }
                          placeholder="Catatan koreksi..."
                        />
                      </td>
                      <td className="py-2.5">
                        {!readOnly ? (
                          <Button size="sm" onClick={() => handleSave(r)}>
                            Simpan & Validasi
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

      <Card>
        <CardHeader>
          <CardTitle>Jejak Audit Perubahan Tabungan ({audits.length})</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 max-h-64 overflow-auto">
          {audits.length === 0 ? (
            <p className="text-sm text-slate-500">Belum ada riwayat perubahan tabungan.</p>
          ) : (
            audits.map((a) => (
              <div
                key={a.id}
                className="rounded border border-slate-200 bg-slate-50 px-3 py-2 text-xs space-y-0.5"
              >
                <p className="font-semibold text-slate-800">
                  {a.aksi} oleh {a.user?.nama ?? "Sistem"} •{" "}
                  {new Date(a.waktu).toLocaleString("id-ID")}
                </p>
                <p className="text-slate-600 font-mono break-all">
                  Sebelum: {JSON.stringify(a.nilaiSebelum)} → Sesudah:{" "}
                  {JSON.stringify(a.nilaiSesudah)}
                </p>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
