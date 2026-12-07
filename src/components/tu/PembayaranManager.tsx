"use client";

import React, { useMemo, useState } from "react";
import { Printer, Receipt } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SelectField } from "@/components/ui/select-field";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { SiswaPicker } from "@/components/ui/siswa-picker";
import { BULAN_SPP, TAHUN_PEMBAYARAN } from "@/lib/validators/fase2";
import {
  computePembayaranSummary,
  filterPembayaranList,
  formatRupiah,
} from "@/lib/reports/pembayaran-report";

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
  const [jenisFilter, setJenisFilter] = useState<string>("ALL");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [kelasFilter, setKelasFilter] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");

  const kelasOptions = useMemo(() => {
    const set = new Set<string>();
    for (const item of list) {
      const namaKelas = item.siswa.kelas?.nama;
      if (namaKelas && namaKelas !== "-") set.add(namaKelas);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, "id", { numeric: true }));
  }, [list]);

  const filteredList = useMemo(
    () =>
      filterPembayaranList(list, {
        jenisFilter,
        statusFilter,
        kelasFilter,
        searchQuery,
      }),
    [list, jenisFilter, statusFilter, kelasFilter, searchQuery]
  );

  const summary = useMemo(() => computePembayaranSummary(filteredList), [filteredList]);

  const pdfReportUrl = useMemo(() => {
    const qs = new URLSearchParams({ mode: "rekap" });
    if (jenisFilter !== "ALL") qs.set("jenis", jenisFilter);
    if (statusFilter !== "ALL") qs.set("status", statusFilter);
    if (kelasFilter !== "ALL") qs.set("kelas", kelasFilter);
    if (searchQuery.trim()) qs.set("q", searchQuery.trim());
    return `/report/pembayaran?${qs.toString()}`;
  }, [jenisFilter, statusFilter, kelasFilter, searchQuery]);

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
              <SiswaPicker
                siswaList={siswaList}
                value={siswaId}
                onChange={setSiswaId}
              />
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
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>
              Daftar Progres Pembayaran ({filteredList.length}
              {filteredList.length !== list.length ? ` dari ${list.length}` : ""})
            </CardTitle>
            <div className="mt-1.5 flex flex-wrap gap-2 text-xs">
              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-slate-700">
                Tagihan: <strong>{formatRupiah(summary.totalTagihan)}</strong>
              </span>
              <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-emerald-700">
                Terbayar: <strong>{formatRupiah(summary.totalTerbayar)}</strong>
              </span>
              <span className="rounded-md bg-amber-50 px-2 py-0.5 text-amber-800">
                Sisa: <strong>{formatRupiah(summary.totalSisa)}</strong>
              </span>
            </div>
          </div>
          <a
            href={pdfReportUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-9 items-center justify-center gap-2 rounded-lg bg-slate-900 px-3.5 text-sm font-medium text-white shadow-sm transition hover:bg-slate-800"
          >
            <Printer className="h-4 w-4" />
            Preview &amp; Cetak PDF
          </a>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-3 rounded-lg border border-slate-200 bg-slate-50/70 p-3 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <Label htmlFor="filter-jenis" className="text-xs text-slate-600">
                Filter Jenis
              </Label>
              <SelectField
                id="filter-jenis"
                value={jenisFilter}
                onChange={(e) => setJenisFilter(e.target.value)}
              >
                <option value="ALL">Semua Jenis</option>
                <option value="SPP">SPP</option>
                <option value="DAFTAR_ULANG">Daftar Ulang</option>
              </SelectField>
            </div>
            <div>
              <Label htmlFor="filter-status" className="text-xs text-slate-600">
                Filter Status
              </Label>
              <SelectField
                id="filter-status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="ALL">Semua Status</option>
                <option value="BELUM">BELUM</option>
                <option value="SEBAGIAN">SEBAGIAN</option>
                <option value="LUNAS">LUNAS</option>
                <option value="TERVALIDASI">TERVALIDASI</option>
              </SelectField>
            </div>
            <div>
              <Label htmlFor="filter-kelas" className="text-xs text-slate-600">
                Filter Kelas
              </Label>
              <SelectField
                id="filter-kelas"
                value={kelasFilter}
                onChange={(e) => setKelasFilter(e.target.value)}
              >
                <option value="ALL">Semua Kelas</option>
                {kelasOptions.map((kls) => (
                  <option key={kls} value={kls}>
                    Kelas {kls}
                  </option>
                ))}
              </SelectField>
            </div>
            <div>
              <Label htmlFor="filter-search" className="text-xs text-slate-600">
                Cari Siswa / NIS / Periode
              </Label>
              <Input
                id="filter-search"
                type="search"
                placeholder="Ketik nama, NIS, atau periode..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>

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
                {filteredList.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-6 text-center text-slate-500">
                      {list.length === 0
                        ? "Belum ada catatan pembayaran."
                        : "Tidak ada data pembayaran yang sesuai filter."}
                    </td>
                  </tr>
                ) : (
                  filteredList.map((p) => (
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
                        {formatRupiah(p.nominalTerbayar)} / {formatRupiah(p.nominal)}
                      </td>
                      <td className="py-2.5 pr-4">
                        <Badge variant={badgeVariant(p.status)}>{p.status}</Badge>
                      </td>
                      <td className="py-2.5">
                        <div className="flex flex-wrap items-center gap-2">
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
                          <a
                            href={`/report/pembayaran?mode=kuitansi&id=${encodeURIComponent(p.id)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex h-8 items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
                            title="Cetak Kuitansi Siswa (PDF)"
                          >
                            <Receipt className="h-3.5 w-3.5" />
                            Kuitansi
                          </a>
                        </div>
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
