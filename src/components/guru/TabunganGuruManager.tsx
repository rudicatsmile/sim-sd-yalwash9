"use client";

import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { tabunganCreateSchema } from "@/lib/validators/fase2";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SelectField } from "@/components/ui/select-field";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";

type TabunganForm = z.infer<typeof tabunganCreateSchema>;

interface SiswaOpt {
  id: string;
  nis: string;
  nama: string;
  kelasNama: string;
}

interface TabunganRow {
  id: string;
  tanggal: string;
  nominal: number;
  ceklisKesesuaian: boolean;
  catatan: string | null;
  siswa: { id: string; nis: string; nama: string };
}

export function TabunganGuruManager({
  siswaList,
  initialRecords,
  todayStr,
  readOnly = false,
}: {
  siswaList: SiswaOpt[];
  initialRecords: TabunganRow[];
  todayStr: string;
  readOnly?: boolean;
}) {
  const [records, setRecords] = useState(initialRecords);
  const [serverError, setServerError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(tabunganCreateSchema),
    mode: "onChange",
    defaultValues: {
      siswaId: siswaList[0]?.id ?? "",
      tanggal: todayStr,
      nominal: 10000,
      catatan: "",
    },
  });

  async function refresh() {
    const res = await fetch("/api/tabungan");
    const json = await res.json();
    if (res.ok && json.data) {
      setRecords(
        json.data.map((r: TabunganRow) => ({
          ...r,
          tanggal: String(r.tanggal).slice(0, 10),
        }))
      );
    }
  }

  async function onSubmit(values: TabunganForm) {
    setServerError(null);
    setSuccess(null);
    const res = await fetch("/api/tabungan", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setServerError(json.error || "Gagal menyimpan setoran tabungan.");
      return;
    }
    setSuccess("Setoran tabungan berhasil disimpan.");
    reset({
      siswaId: values.siswaId,
      tanggal: todayStr,
      nominal: 10000,
      catatan: "",
    });
    await refresh();
  }

  return (
    <div className="space-y-6">
      {readOnly && (
        <Alert variant="info">
          Mode Pantau Super Admin (Baca-Saja): menampilkan riwayat tabungan seluruh siswa.
        </Alert>
      )}
      {serverError && <Alert variant="error">{serverError}</Alert>}
      {success && <Alert variant="success">{success}</Alert>}

      {!readOnly && (
      <Card>
        <CardHeader>
          <CardTitle>Input Setoran Tabungan Siswa (FR-GK-03)</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4" noValidate>
            <div className="space-y-1">
              <Label>Siswa *</Label>
              <SelectField {...register("siswaId")}>
                {siswaList.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.nama} ({s.kelasNama})
                  </option>
                ))}
              </SelectField>
              {errors.siswaId && <p className="text-xs text-red-600">{errors.siswaId.message}</p>}
            </div>

            <div className="space-y-1">
              <Label>Tanggal *</Label>
              <Input type="date" {...register("tanggal")} />
              {errors.tanggal && <p className="text-xs text-red-600">{errors.tanggal.message}</p>}
            </div>

            <div className="space-y-1">
              <Label>Nominal (Rp) *</Label>
              <Input type="number" min={1} step={500} {...register("nominal")} />
              {errors.nominal && <p className="text-xs text-red-600">{errors.nominal.message}</p>}
            </div>

            <div className="space-y-1">
              <Label>Catatan</Label>
              <Input placeholder="Opsional" {...register("catatan")} />
            </div>

            <div className="sm:col-span-2 lg:col-span-4 flex justify-end">
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? "Menyimpan..." : "Simpan Tabungan"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Riwayat Tabungan Kronologis ({records.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <th className="py-2 pr-4">Tanggal</th>
                  <th className="py-2 pr-4">Siswa</th>
                  <th className="py-2 pr-4">Nominal</th>
                  <th className="py-2 pr-4">Status TU</th>
                  <th className="py-2">Catatan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {records.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-6 text-center text-slate-500">
                      Belum ada catatan tabungan.
                    </td>
                  </tr>
                ) : (
                  records.map((r) => (
                    <tr key={r.id}>
                      <td className="py-2.5 pr-4 font-mono text-xs">{r.tanggal}</td>
                      <td className="py-2.5 pr-4 font-medium">{r.siswa.nama}</td>
                      <td className="py-2.5 pr-4 font-semibold text-emerald-700">
                        Rp {r.nominal.toLocaleString("id-ID")}
                      </td>
                      <td className="py-2.5 pr-4">
                        <Badge variant={r.ceklisKesesuaian ? "success" : "warning"}>
                          {r.ceklisKesesuaian ? "Sesuai / Tervalidasi" : "Belum Dicek TU"}
                        </Badge>
                      </td>
                      <td className="py-2.5 text-slate-600 text-xs">{r.catatan || "-"}</td>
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
