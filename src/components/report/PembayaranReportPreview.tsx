"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, FileSpreadsheet, Printer, Receipt } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SelectField } from "@/components/ui/select-field";
import { useSystemConfig } from "@/components/providers/SystemConfigProvider";
import {
  computePembayaranSummary,
  filterPembayaranList,
  formatJenisPembayaran,
  formatRupiah,
  getUniquePembayaranKelas,
  type PembayaranReportItem,
} from "@/lib/reports/pembayaran-report";

export function PembayaranReportPreview({
  items,
  initialMode,
  initialTxId,
  initialJenis,
  initialStatus,
  initialKelas,
  initialQuery,
  petugasNama,
  tanggalCetakLabel,
}: {
  items: PembayaranReportItem[];
  initialMode: "rekap" | "kuitansi";
  initialTxId: string;
  initialJenis: string;
  initialStatus: string;
  initialKelas: string;
  initialQuery: string;
  petugasNama: string;
  tanggalCetakLabel: string;
}) {
  const sysConfig = useSystemConfig();
  const [mode, setMode] = useState<"rekap" | "kuitansi">(initialMode);
  const [selectedTxId, setSelectedTxId] = useState(
    initialTxId || items[0]?.id || ""
  );
  const [jenisFilter, setJenisFilter] = useState(initialJenis || "ALL");
  const [statusFilter, setStatusFilter] = useState(initialStatus || "ALL");
  const [kelasFilter, setKelasFilter] = useState(initialKelas || "ALL");
  const [searchQuery, setSearchQuery] = useState(initialQuery || "");

  const kelasOptions = useMemo(() => getUniquePembayaranKelas(items), [items]);

  const filtered = useMemo(
    () =>
      filterPembayaranList(items, {
        jenisFilter,
        statusFilter,
        kelasFilter,
        searchQuery,
      }),
    [items, jenisFilter, statusFilter, kelasFilter, searchQuery]
  );

  const summary = useMemo(() => computePembayaranSummary(filtered), [filtered]);

  const activeTx = useMemo(
    () => items.find((i) => i.id === selectedTxId) ?? filtered[0] ?? items[0] ?? null,
    [items, filtered, selectedTxId]
  );

  return (
    <div className="min-h-screen bg-slate-200/80 pb-12 print:bg-white print:pb-0">
      <style jsx global>{`
        @media print {
          @page {
            size: A4 portrait;
            margin: 12mm;
          }
          body {
            background: #ffffff !important;
          }
        }
      `}</style>

      {/* Toolbar Non-Cetak */}
      <div className="sticky top-0 z-30 border-b border-slate-300 bg-white/95 backdrop-blur px-4 py-3 shadow-xs print:hidden">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Button asChild variant="outline" size="sm">
              <Link href="/tu-keuangan">
                <ArrowLeft className="h-4 w-4 mr-1" />
                Kembali
              </Link>
            </Button>

            <div className="inline-flex rounded-md border border-slate-200 p-0.5 bg-slate-50">
              <button
                type="button"
                onClick={() => setMode("rekap")}
                className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium transition ${
                  mode === "rekap"
                    ? "bg-emerald-700 text-white shadow-xs"
                    : "text-slate-700 hover:bg-white"
                }`}
              >
                <FileSpreadsheet className="h-3.5 w-3.5" />
                Rekap Progres Pembayaran
              </button>
              <button
                type="button"
                onClick={() => setMode("kuitansi")}
                className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium transition ${
                  mode === "kuitansi"
                    ? "bg-emerald-700 text-white shadow-xs"
                    : "text-slate-700 hover:bg-white"
                }`}
              >
                <Receipt className="h-3.5 w-3.5" />
                Kuitansi Siswa
              </button>
            </div>
          </div>

          <Button type="button" size="sm" onClick={() => window.print()}>
            <Printer className="h-4 w-4 mr-1.5" />
            Cetak / Simpan sebagai PDF
          </Button>
        </div>

        {/* Kontrol Filter Toolbar */}
        <div className="mx-auto mt-2.5 flex max-w-6xl flex-wrap items-center gap-2">
          {mode === "rekap" ? (
            <>
              <SelectField
                aria-label="Filter Jenis Pembayaran"
                value={jenisFilter}
                onChange={(e) => setJenisFilter(e.target.value)}
                className="h-8 w-36 text-xs"
              >
                <option value="ALL">Semua Jenis</option>
                <option value="SPP">SPP</option>
                <option value="DAFTAR_ULANG">Daftar Ulang</option>
              </SelectField>
              <SelectField
                aria-label="Filter Status Pembayaran"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="h-8 w-40 text-xs"
              >
                <option value="ALL">Semua Status</option>
                <option value="BELUM">Belum</option>
                <option value="SEBAGIAN">Sebagian</option>
                <option value="LUNAS">Lunas</option>
                <option value="TERVALIDASI">Tervalidasi</option>
              </SelectField>
              <SelectField
                aria-label="Filter Kelas"
                value={kelasFilter}
                onChange={(e) => setKelasFilter(e.target.value)}
                className="h-8 w-36 text-xs"
              >
                <option value="ALL">Semua Kelas</option>
                {kelasOptions.map((k) => (
                  <option key={k} value={k}>
                    Kelas {k}
                  </option>
                ))}
              </SelectField>
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama, NIS, atau periode..."
                className="h-8 w-56 text-xs"
              />
            </>
          ) : (
            <SelectField
              aria-label="Pilih Transaksi Kuitansi"
              value={activeTx?.id ?? ""}
              onChange={(e) => setSelectedTxId(e.target.value)}
              className="h-8 max-w-md text-xs"
            >
              {items.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.siswa.nama} ({item.siswa.kelasNama}) — {formatJenisPembayaran(item.jenis)}{" "}
                  {item.periode} [{item.status}]
                </option>
              ))}
            </SelectField>
          )}
        </div>
      </div>

      {/* Lembar Pratinjau A4 */}
      <div className="mx-auto mt-6 max-w-[210mm] bg-white p-8 shadow-lg print:mt-0 print:p-0 print:shadow-none">
        {/* Kop Sekolah Dinamis */}
        <header className="flex items-center gap-4 border-b-2 border-slate-900 pb-4">
          <div className="h-16 w-16 shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={sysConfig.logoUrl}
              alt={`Logo ${sysConfig.namaSekolah}`}
              className="h-full w-full object-contain"
            />
          </div>
          <div className="flex-1 text-center">
            <p className="text-xs uppercase tracking-wider text-slate-600 font-semibold">
              {sysConfig.namaAplikasi}
            </p>
            <h1 className="text-xl font-bold uppercase text-slate-900">
              {sysConfig.namaSekolah}
            </h1>
            <p className="text-xs text-slate-700">
              {[sysConfig.subjudul, sysConfig.alamat].filter(Boolean).join(" — ")}
            </p>
            <p className="text-[11px] text-slate-600">
              {[
                sysConfig.npsn ? `NPSN: ${sysConfig.npsn}` : "",
                sysConfig.telepon ? `Telp: ${sysConfig.telepon}` : "",
                sysConfig.email ? `Email: ${sysConfig.email}` : "",
                sysConfig.website || "",
              ]
                .filter(Boolean)
                .join(" • ")}
            </p>
          </div>
          <div className="w-16 shrink-0" />
        </header>

        {/* MODE 1: REKAP DAFTAR PROGRES PEMBAYARAN */}
        {mode === "rekap" && (
          <div className="mt-5 space-y-4">
            <div className="text-center">
              <h2 className="text-base font-bold uppercase underline">
                Laporan Rekap Progres Pembayaran Siswa
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Filter:{" "}
                {jenisFilter === "ALL" ? "Semua Jenis" : formatJenisPembayaran(jenisFilter as "SPP" | "DAFTAR_ULANG")}{" "}
                • {statusFilter === "ALL" ? "Semua Status" : statusFilter} •{" "}
                {kelasFilter === "ALL" ? "Semua Kelas" : `Kelas ${kelasFilter}`}
                {searchQuery ? ` • Kata kunci: "${searchQuery}"` : ""}
              </p>
            </div>

            <div className="grid grid-cols-4 gap-2 text-xs border border-slate-300 rounded p-2.5 bg-slate-50 print:bg-white">
              <div>
                <p className="text-slate-500">Jumlah Catatan</p>
                <p className="font-bold text-slate-900">{summary.count} transaksi</p>
              </div>
              <div>
                <p className="text-slate-500">Total Tagihan</p>
                <p className="font-bold text-slate-900">{formatRupiah(summary.totalTagihan)}</p>
              </div>
              <div>
                <p className="text-slate-500">Total Terbayar</p>
                <p className="font-bold text-emerald-700">{formatRupiah(summary.totalTerbayar)}</p>
              </div>
              <div>
                <p className="text-slate-500">Sisa / Tunggakan</p>
                <p className="font-bold text-red-700">{formatRupiah(summary.totalSisa)}</p>
              </div>
            </div>

            <table className="w-full border-collapse border border-slate-400 text-[11px]">
              <thead>
                <tr className="bg-slate-100 text-slate-900">
                  <th className="border border-slate-400 px-1.5 py-1.5 text-center w-8">No</th>
                  <th className="border border-slate-400 px-2 py-1.5 text-left">Siswa &amp; NIS</th>
                  <th className="border border-slate-400 px-1.5 py-1.5 text-center w-14">Kelas</th>
                  <th className="border border-slate-400 px-2 py-1.5 text-left">Jenis &amp; Periode</th>
                  <th className="border border-slate-400 px-2 py-1.5 text-right">Tagihan</th>
                  <th className="border border-slate-400 px-2 py-1.5 text-right">Terbayar</th>
                  <th className="border border-slate-400 px-2 py-1.5 text-right">Sisa</th>
                  <th className="border border-slate-400 px-1.5 py-1.5 text-center w-20">Status</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td
                      colSpan={8}
                      className="border border-slate-400 px-3 py-4 text-center text-slate-500"
                    >
                      Tidak ada data pembayaran sesuai filter terpilih.
                    </td>
                  </tr>
                ) : (
                  filtered.map((item, idx) => {
                    const sisa = Math.max(0, item.nominal - item.nominalTerbayar);
                    return (
                      <tr key={item.id}>
                        <td className="border border-slate-400 px-1.5 py-1 text-center">
                          {idx + 1}
                        </td>
                        <td className="border border-slate-400 px-2 py-1">
                          <span className="font-medium text-slate-900">{item.siswa.nama}</span>
                          <br />
                          <span className="font-mono text-[10px] text-slate-600">
                            NIS: {item.siswa.nis}
                          </span>
                        </td>
                        <td className="border border-slate-400 px-1.5 py-1 text-center">
                          {item.siswa.kelasNama}
                        </td>
                        <td className="border border-slate-400 px-2 py-1">
                          <span className="font-medium">{formatJenisPembayaran(item.jenis)}</span>
                          <br />
                          <span className="text-[10px] text-slate-600">{item.periode}</span>
                        </td>
                        <td className="border border-slate-400 px-2 py-1 text-right font-mono">
                          {formatRupiah(item.nominal)}
                        </td>
                        <td className="border border-slate-400 px-2 py-1 text-right font-mono">
                          {formatRupiah(item.nominalTerbayar)}
                        </td>
                        <td className="border border-slate-400 px-2 py-1 text-right font-mono">
                          {formatRupiah(sisa)}
                        </td>
                        <td className="border border-slate-400 px-1.5 py-1 text-center font-semibold">
                          {item.status}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
              {filtered.length > 0 && (
                <tfoot>
                  <tr className="bg-slate-100 font-bold">
                    <td colSpan={4} className="border border-slate-400 px-2 py-1.5 text-right">
                      TOTAL ({summary.count} data)
                    </td>
                    <td className="border border-slate-400 px-2 py-1.5 text-right font-mono">
                      {formatRupiah(summary.totalTagihan)}
                    </td>
                    <td className="border border-slate-400 px-2 py-1.5 text-right font-mono">
                      {formatRupiah(summary.totalTerbayar)}
                    </td>
                    <td className="border border-slate-400 px-2 py-1.5 text-right font-mono">
                      {formatRupiah(summary.totalSisa)}
                    </td>
                    <td className="border border-slate-400 px-1.5 py-1.5" />
                  </tr>
                </tfoot>
              )}
            </table>

            <footer className="mt-10 grid grid-cols-2 gap-8 text-xs text-slate-800 break-inside-avoid">
              <div className="text-center">
                <p>Mengetahui,</p>
                <p>Kepala {sysConfig.namaSekolah}</p>
                <div className="h-16" />
                <p className="font-semibold underline">( ........................................ )</p>
              </div>
              <div className="text-center">
                <p>
                  {sysConfig.subjudul || "Jakarta"},{" "}
                  <span className="font-medium">{tanggalCetakLabel}</span>
                </p>
                <p>Petugas TU Keuangan</p>
                <div className="h-16" />
                <p className="font-semibold underline">{petugasNama}</p>
              </div>
            </footer>
          </div>
        )}

        {/* MODE 2: KUITANSI / BUKTI PEMBAYARAN SISWA */}
        {mode === "kuitansi" && (
          <div className="mt-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-300 pb-2">
              <h2 className="text-base font-bold uppercase">
                Bukti / Kuitansi Pembayaran Siswa
              </h2>
              {activeTx && (
                <span className="font-mono text-[11px] text-slate-600">
                  No. Ref: {activeTx.id}
                </span>
              )}
            </div>

            {!activeTx ? (
              <p className="py-8 text-center text-sm text-slate-500">
                Belum ada transaksi pembayaran yang dapat dicetak.
              </p>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-x-8 gap-y-1.5 text-xs border border-slate-300 rounded p-3 bg-slate-50/50 print:bg-white">
                  <div className="flex justify-between">
                    <span className="text-slate-600">Nama Siswa</span>
                    <span className="font-bold">{activeTx.siswa.nama}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Tahun Ajaran</span>
                    <span className="font-semibold">{activeTx.tahunAjaranLabel}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">NIS / Kelas</span>
                    <span className="font-mono">
                      {activeTx.siswa.nis} / Kelas {activeTx.siswa.kelasNama}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Tanggal Input</span>
                    <span>{new Date(activeTx.createdAt).toLocaleDateString("id-ID")}</span>
                  </div>
                </div>

                <table className="w-full border-collapse border border-slate-400 text-xs">
                  <thead>
                    <tr className="bg-slate-100 text-slate-900">
                      <th className="border border-slate-400 px-3 py-2 text-left">Keterangan</th>
                      <th className="border border-slate-400 px-3 py-2 text-left">Periode</th>
                      <th className="border border-slate-400 px-3 py-2 text-right">Tagihan</th>
                      <th className="border border-slate-400 px-3 py-2 text-right">Dibayar</th>
                      <th className="border border-slate-400 px-3 py-2 text-right">Sisa</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td className="border border-slate-400 px-3 py-2 font-semibold">
                        Pembayaran {formatJenisPembayaran(activeTx.jenis)}
                      </td>
                      <td className="border border-slate-400 px-3 py-2">{activeTx.periode}</td>
                      <td className="border border-slate-400 px-3 py-2 text-right font-mono">
                        {formatRupiah(activeTx.nominal)}
                      </td>
                      <td className="border border-slate-400 px-3 py-2 text-right font-mono font-bold">
                        {formatRupiah(activeTx.nominalTerbayar)}
                      </td>
                      <td className="border border-slate-400 px-3 py-2 text-right font-mono">
                        {formatRupiah(Math.max(0, activeTx.nominal - activeTx.nominalTerbayar))}
                      </td>
                    </tr>
                  </tbody>
                </table>

                <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-slate-300 px-3 py-2 text-xs">
                  <div>
                    <span className="text-slate-600">Catatan:</span>{" "}
                    <span className="font-medium">{activeTx.catatan || "-"}</span>
                  </div>
                  <div>
                    Status:{" "}
                    <span className="font-bold uppercase">{activeTx.status}</span>
                    {activeTx.tervalidasiOlehNama && (
                      <span className="text-slate-600">
                        {" "}
                        ({activeTx.tervalidasiOlehNama}
                        {activeTx.tervalidasiPada
                          ? `, ${new Date(activeTx.tervalidasiPada).toLocaleDateString("id-ID")}`
                          : ""}
                        )
                      </span>
                    )}
                  </div>
                </div>

                <footer className="mt-10 grid grid-cols-2 gap-8 text-xs text-slate-800 break-inside-avoid">
                  <div className="text-center">
                    <p>Penyetor / Orang Tua / Wali,</p>
                    <div className="h-16" />
                    <p className="font-semibold underline">( ........................................ )</p>
                  </div>
                  <div className="text-center">
                    <p>
                      {sysConfig.subjudul || "Jakarta"},{" "}
                      <span className="font-medium">{tanggalCetakLabel}</span>
                    </p>
                    <p>TU Keuangan</p>
                    <div className="h-16" />
                    <p className="font-semibold underline">
                      {activeTx.tervalidasiOlehNama ?? activeTx.dicatatOlehNama ?? petugasNama}
                    </p>
                  </div>
                </footer>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
