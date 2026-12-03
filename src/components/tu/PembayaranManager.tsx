"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SelectField } from "@/components/ui/select-field";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { BULAN_SPP, TAHUN_PEMBAYARAN } from "@/lib/validators/fase2";

interface SiswaOpt {
  id: string;
  nis: string;
  nama: string;
  kelasNama: string;
}

interface PembayaranRow {
  id: string;
  jenis: "SPP" | "DAFTAR_ULANG";
  periode: string;
  nominal: number;
  nominalTerbayar: number;
  status: "BELUM" | "SEBAGIAN" | "LUNAS" | "TERVALIDASI";
  catatan: string | null;
  siswa: { id: string; nis: string; nama: string; kelas: { nama: string } | null };
  tervalidasiOleh: { nama: string } | null;
}

export function PembayaranManager({
  siswaList,
  tahunAjaranId,
  initialList,
  readOnly = false,
}: {
  siswaList: SiswaOpt[];
  tahunAjaranId: string;
  initialList: PembayaranRow[];
  readOnly?: boolean;
}) {
  const [list, setList] = useState(initialList);
  const [siswaId, setSiswaId] = useState(siswaList[0]?.id ?? "");
  const [jenis, setJenis] = useState<"SPP" | "DAFTAR_ULANG">("SPP");
  const [sppBulan, setSppBulan] = useState<string>("Juli");
  const [periodeTahun, setPeriodeTahun] = useState<string>("2026");
  const [nominal, setNominal] = useState("350000");
  const [nominalTerbayar, setNominalTerbayar] = useState("350000");
  const [status, setStatus] = useState<"BELUM" | "SEBAGIAN" | "LUNAS">("LUNAS");
  const [catatan, setCatatan] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const computedPeriode = jenis === "SPP" ? `${sppBulan} ${periodeTahun}` : periodeTahun;

  function handleStatusChange(nextStatus: "BELUM" | "SEBAGIAN" | "LUNAS") {
    setStatus(nextStatus);
    if (nextStatus === "BELUM") {
      setNominalTerbayar("0");
    } else if (nextStatus === "LUNAS") {
      setNominalTerbayar(nominal);
    }
  }

  function handleNominalChange(nextNominal: string) {
    setNominal(nextNominal);
    if (status === "LUNAS") {
      setNominalTerbayar(nextNominal);
    }
  }

  async function refresh() {
    const res = await fetch("/api/pembayaran");
    const json = await res.json();
    if (res.ok && json.data) {
      setList(json.data);
    }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    const res = await fetch("/api/pembayaran", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        siswaId,
        tahunAjaranId,
        jenis,
        periode: computedPeriode,
        nominal: Number(nominal),
        nominalTerbayar: Number(nominalTerbayar),
        status,
        catatan: catatan.trim() || null,
      }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(json.error || "Gagal menyimpan progres pembayaran.");
      return;
    }
    setSuccess(
      "Pembayaran dicatat. Klik 'Validasi' agar pembayaran tampil di dashboard Orang Tua."
    );
    setCatatan("");
    await refresh();
  }

  async function handleValidasi(row: PembayaranRow) {
    if (
      !window.confirm(
        `Validasi pembayaran ${row.jenis} (${row.periode}) atas nama ${row.siswa.nama}?`
      )
    ) {
      return;
    }
    setError(null);
    setSuccess(null);
    const res = await fetch(`/api/pembayaran/${row.id}/validasi`, { method: "POST" });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(json.error || "Gagal memvalidasi pembayaran.");
      return;
    }
    setSuccess(`Pembayaran ${row.siswa.nama} telah TERVALIDASI dan siap tampil ke Orang Tua.`);
    await refresh();
  }

  const badgeVariant = (s: PembayaranRow["status"]) => {
    if (s === "TERVALIDASI") return "success";
    if (s === "LUNAS") return "default";
    if (s === "SEBAGIAN") return "warning";
    return "danger";
  };

  return (
    <div className="space-y-6">
      {readOnly && (
        <Alert variant="info">
          Mode Pantau Super Admin (Baca-Saja): menampilkan seluruh progres pembayaran tanpa hak validasi/ubah.
        </Alert>
      )}
      {error && <Alert variant="error">{error}</Alert>}
      {success && <Alert variant="success">{success}</Alert>}

      {!readOnly && (
      <Card>
        <CardHeader>
          <CardTitle>Input Progres Pembayaran (FR-TU-04)</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreate} className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="space-y-1">
              <Label>Siswa *</Label>
              <SelectField value={siswaId} onChange={(e) => setSiswaId(e.target.value)}>
                {siswaList.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.nama} ({s.kelasNama})
                  </option>
                ))}
              </SelectField>
            </div>

            <div className="space-y-1">
              <Label>Jenis *</Label>
              <SelectField
                value={jenis}
                onChange={(e) => setJenis(e.target.value as "SPP" | "DAFTAR_ULANG")}
              >
                <option value="SPP">SPP</option>
                <option value="DAFTAR_ULANG">Daftar Ulang</option>
              </SelectField>
            </div>

            <div className="space-y-1">
              <Label>{jenis === "SPP" ? "Periode (Bulan & Tahun) *" : "Periode (Tahun) *"}</Label>
              {jenis === "SPP" ? (
                <div className="grid grid-cols-2 gap-2">
                  <SelectField
                    aria-label="Bulan Periode SPP"
                    value={sppBulan}
                    onChange={(e) => setSppBulan(e.target.value)}
                  >
                    {BULAN_SPP.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </SelectField>
                  <SelectField
                    aria-label="Tahun Periode SPP"
                    value={periodeTahun}
                    onChange={(e) => setPeriodeTahun(e.target.value)}
                  >
                    {TAHUN_PEMBAYARAN.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </SelectField>
                </div>
              ) : (
                <SelectField
                  aria-label="Tahun Daftar Ulang"
                  value={periodeTahun}
                  onChange={(e) => setPeriodeTahun(e.target.value)}
                >
                  {TAHUN_PEMBAYARAN.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </SelectField>
              )}
            </div>

            <div className="space-y-1">
              <Label>Nominal Tagihan (Rp) *</Label>
              <Input
                type="number"
                min={1}
                value={nominal}
                onChange={(e) => handleNominalChange(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1">
              <Label>Nominal Terbayar (Rp) *</Label>
              <Input
                type="number"
                min={0}
                value={nominalTerbayar}
                onChange={(e) => setNominalTerbayar(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1">
              <Label>Status Progres *</Label>
              <SelectField
                value={status}
                onChange={(e) =>
                  handleStatusChange(e.target.value as "BELUM" | "SEBAGIAN" | "LUNAS")
                }
              >
                <option value="BELUM">Belum</option>
                <option value="SEBAGIAN">Sebagian</option>
                <option value="LUNAS">Lunas (Menunggu Validasi)</option>
              </SelectField>
            </div>

            <div className="sm:col-span-2 lg:col-span-3 space-y-1">
              <Label>Catatan</Label>
              <Input
                value={catatan}
                onChange={(e) => setCatatan(e.target.value)}
                placeholder="No. kwitansi atau catatan pembayaran..."
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-3 flex justify-end">
              <Button type="submit">Simpan Pembayaran</Button>
            </div>
          </form>
        </CardContent>
      </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Daftar Progres Pembayaran ({list.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <th className="py-2 pr-4">Siswa</th>
                  <th className="py-2 pr-4">Jenis & Periode</th>
                  <th className="py-2 pr-4">Terbayar / Tagihan</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {list.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-6 text-center text-slate-500">
                      Belum ada catatan pembayaran.
                    </td>
                  </tr>
                ) : (
                  list.map((p) => (
                    <tr key={p.id}>
                      <td className="py-2.5 pr-4">
                        <p className="font-medium text-slate-900">{p.siswa.nama}</p>
                        <p className="text-xs text-slate-500">
                          NIS: {p.siswa.nis} • Kelas {p.siswa.kelas?.nama ?? "-"}
                        </p>
                      </td>
                      <td className="py-2.5 pr-4">
                        <span className="font-medium">{p.jenis}</span>{" "}
                        <span className="text-xs text-slate-500">({p.periode})</span>
                      </td>
                      <td className="py-2.5 pr-4 font-mono text-xs">
                        Rp {p.nominalTerbayar.toLocaleString("id-ID")} / Rp{" "}
                        {p.nominal.toLocaleString("id-ID")}
                      </td>
                      <td className="py-2.5 pr-4">
                        <Badge variant={badgeVariant(p.status)}>{p.status}</Badge>
                      </td>
                      <td className="py-2.5">
                        {p.status !== "TERVALIDASI" ? (
                          !readOnly ? (
                            <Button size="sm" onClick={() => handleValidasi(p)}>
                              Validasi
                            </Button>
                          ) : (
                            <span className="text-xs text-slate-400">Menunggu TU Keuangan</span>
                          )
                        ) : (
                          <span className="text-xs text-emerald-700 font-medium">
                            Tervalidasi ({p.tervalidasiOleh?.nama ?? "TU Keuangan"})
                          </span>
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
