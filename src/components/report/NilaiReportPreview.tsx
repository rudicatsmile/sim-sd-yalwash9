"use client";

import React, { useMemo, useState } from "react";
import { ArrowLeft, Printer, FileText, Users, BookOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SelectField } from "@/components/ui/select-field";
import { useSystemConfig } from "@/components/providers/SystemConfigProvider";
import {
  buildLegerRows,
  computeStatistikNilai,
  getPredikatDeskripsi,
  getPredikatHuruf,
  type NilaiReportMode,
  type ReportMapelItem,
  type ReportNilaiRow,
  type ReportSiswaItem,
} from "@/lib/reports/nilai-report";

export function NilaiReportPreview({
  initialMode,
  canSwitchClassReports,
  kelasInfo,
  tahunAjaranLabel,
  waliKelasNama,
  guruPengampuNama,
  initialMapelId,
  initialSiswaId,
  siswaList,
  mapelList,
  nilaiRows,
  tanggalCetakLabel,
}: {
  initialMode: NilaiReportMode;
  canSwitchClassReports: boolean;
  kelasInfo: { id: string; nama: string; jenjang: string };
  tahunAjaranLabel: string;
  waliKelasNama: string | null;
  guruPengampuNama: string;
  initialMapelId: string;
  initialSiswaId: string;
  siswaList: ReportSiswaItem[];
  mapelList: ReportMapelItem[];
  nilaiRows: ReportNilaiRow[];
  tanggalCetakLabel: string;
}) {
  const sysConfig = useSystemConfig();
  const [mode, setMode] = useState<NilaiReportMode>(
    canSwitchClassReports ? initialMode : "mapel"
  );
  const [selectedMapelId, setSelectedMapelId] = useState(
    initialMapelId || mapelList[0]?.id || ""
  );
  const [selectedSiswaId, setSelectedSiswaId] = useState(
    initialSiswaId || siswaList[0]?.id || ""
  );

  const activeMapel = mapelList.find((m) => m.id === selectedMapelId) ?? mapelList[0] ?? null;
  const activeSiswa = siswaList.find((s) => s.id === selectedSiswaId) ?? siswaList[0] ?? null;

  // Data Mode 1: Rekap Mapel Terpilih
  const mapelRekap = useMemo(() => {
    const bySiswa = new Map<string, ReportNilaiRow>();
    if (activeMapel) {
      for (const r of nilaiRows) {
        if (r.mapelId === activeMapel.id) {
          bySiswa.set(r.siswaId, r);
        }
      }
    }
    const rows = siswaList.map((s) => ({
      siswa: s,
      nilai: bySiswa.get(s.id) ?? null,
    }));
    const stats = computeStatistikNilai(
      rows.map((r) => r.nilai?.nilaiAkhir).filter((v): v is number => typeof v === "number")
    );
    return { rows, stats };
  }, [siswaList, nilaiRows, activeMapel]);

  // Data Mode 2: Leger Semua Mapel
  const legerRows = useMemo(
    () => buildLegerRows(siswaList, mapelList, nilaiRows),
    [siswaList, mapelList, nilaiRows]
  );

  // Data Mode 3: Rapor Per Siswa
  const raporSiswaRows = useMemo(() => {
    if (!activeSiswa) return [];
    const byMapel = new Map<string, ReportNilaiRow>();
    for (const r of nilaiRows) {
      if (r.siswaId === activeSiswa.id) byMapel.set(r.mapelId, r);
    }
    return mapelList.map((m) => ({
      mapel: m,
      nilai: byMapel.get(m.id) ?? null,
    }));
  }, [activeSiswa, mapelList, nilaiRows]);

  const isLandscape = mode === "leger" && mapelList.length > 5;

  return (
    <div className="min-h-screen bg-slate-200/80 pb-12 print:bg-white print:pb-0">
      <style jsx global>{`
        @media print {
          @page {
            size: A4 ${isLandscape ? "landscape" : "portrait"};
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
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => window.history.back()}
            >
              <ArrowLeft className="h-4 w-4 mr-1" />
              Kembali
            </Button>

            <div className="inline-flex rounded-md border border-slate-200 p-0.5 bg-slate-50">
              <button
                type="button"
                onClick={() => setMode("mapel")}
                className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium transition ${
                  mode === "mapel"
                    ? "bg-emerald-700 text-white shadow-xs"
                    : "text-slate-700 hover:bg-white"
                }`}
              >
                <BookOpen className="h-3.5 w-3.5" />
                Rekap Per Mapel
              </button>
              {canSwitchClassReports && (
                <>
                  <button
                    type="button"
                    onClick={() => setMode("leger")}
                    className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium transition ${
                      mode === "leger"
                        ? "bg-emerald-700 text-white shadow-xs"
                        : "text-slate-700 hover:bg-white"
                    }`}
                  >
                    <Users className="h-3.5 w-3.5" />
                    Leger Semua Mapel
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode("rapor")}
                    className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium transition ${
                      mode === "rapor"
                        ? "bg-emerald-700 text-white shadow-xs"
                        : "text-slate-700 hover:bg-white"
                    }`}
                  >
                    <FileText className="h-3.5 w-3.5" />
                    Rapor Per Siswa
                  </button>
                </>
              )}
            </div>

            {mode === "mapel" && mapelList.length > 0 && (
              <SelectField
                aria-label="Pilih Mata Pelajaran"
                value={selectedMapelId}
                onChange={(e) => setSelectedMapelId(e.target.value)}
                className="h-8 w-52 text-xs"
              >
                {mapelList.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.nama} ({m.kode})
                  </option>
                ))}
              </SelectField>
            )}

            {mode === "rapor" && siswaList.length > 0 && (
              <SelectField
                aria-label="Pilih Siswa"
                value={selectedSiswaId}
                onChange={(e) => setSelectedSiswaId(e.target.value)}
                className="h-8 w-56 text-xs"
              >
                {siswaList.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.nama} ({s.nis})
                  </option>
                ))}
              </SelectField>
            )}
          </div>

          <Button type="button" size="sm" onClick={() => window.print()}>
            <Printer className="h-4 w-4 mr-1.5" />
            Cetak / Simpan sebagai PDF
          </Button>
        </div>
      </div>

      {/* Lembar Pratinjau A4 */}
      <div
        className={`mx-auto mt-6 bg-white p-8 shadow-lg print:mt-0 print:p-0 print:shadow-none ${
          isLandscape ? "max-w-[297mm]" : "max-w-[210mm]"
        }`}
      >
        {/* Kop Surat Dinamis dari Konfigurasi Sistem */}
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

        {/* MODE 1: REKAP NILAI MATA PELAJARAN */}
        {mode === "mapel" && (
          <div className="mt-5 space-y-4">
            <div className="text-center">
              <h2 className="text-base font-bold uppercase underline">
                Laporan Rekap Nilai Mata Pelajaran
              </h2>
            </div>

            <div className="grid grid-cols-2 gap-x-8 gap-y-1 text-xs border border-slate-300 rounded p-3 bg-slate-50/50 print:bg-white">
              <div className="flex justify-between">
                <span className="text-slate-600">Kelas / Jenjang</span>
                <span className="font-semibold">
                  {kelasInfo.nama} (Jenjang {kelasInfo.jenjang})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Tahun Ajaran</span>
                <span className="font-semibold">{tahunAjaranLabel}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Mata Pelajaran</span>
                <span className="font-semibold">
                  {activeMapel ? `${activeMapel.nama} (${activeMapel.kode})` : "-"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Wali Kelas / Guru</span>
                <span className="font-semibold">{waliKelasNama ?? guruPengampuNama}</span>
              </div>
            </div>

            <table className="w-full border-collapse border border-slate-400 text-xs">
              <thead>
                <tr className="bg-slate-100 text-slate-900">
                  <th className="border border-slate-400 px-2 py-1.5 text-center w-9">No</th>
                  <th className="border border-slate-400 px-2 py-1.5 text-left w-24">NIS</th>
                  <th className="border border-slate-400 px-2 py-1.5 text-left">Nama Siswa</th>
                  <th className="border border-slate-400 px-2 py-1.5 text-center w-16">Formatif</th>
                  <th className="border border-slate-400 px-2 py-1.5 text-center w-16">Sumatif</th>
                  <th className="border border-slate-400 px-2 py-1.5 text-center w-14">STS</th>
                  <th className="border border-slate-400 px-2 py-1.5 text-center w-14">SAS</th>
                  <th className="border border-slate-400 px-2 py-1.5 text-center w-20">Nilai Akhir</th>
                  <th className="border border-slate-400 px-2 py-1.5 text-center w-16">Predikat</th>
                </tr>
              </thead>
              <tbody>
                {mapelRekap.rows.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="border border-slate-400 px-3 py-4 text-center text-slate-500">
                      Belum ada siswa aktif di kelas ini.
                    </td>
                  </tr>
                ) : (
                  mapelRekap.rows.map((r, idx) => (
                    <tr key={r.siswa.id}>
                      <td className="border border-slate-400 px-2 py-1 text-center">{idx + 1}</td>
                      <td className="border border-slate-400 px-2 py-1 font-mono">{r.siswa.nis}</td>
                      <td className="border border-slate-400 px-2 py-1 font-medium">{r.siswa.nama}</td>
                      <td className="border border-slate-400 px-2 py-1 text-center">
                        {r.nilai?.rataFormatif ?? "-"}
                      </td>
                      <td className="border border-slate-400 px-2 py-1 text-center">
                        {r.nilai?.rataSumatifHarian ?? "-"}
                      </td>
                      <td className="border border-slate-400 px-2 py-1 text-center">
                        {r.nilai?.nilaiSTS ?? "-"}
                      </td>
                      <td className="border border-slate-400 px-2 py-1 text-center">
                        {r.nilai?.nilaiSAS ?? "-"}
                      </td>
                      <td className="border border-slate-400 px-2 py-1 text-center font-bold">
                        {r.nilai ? r.nilai.nilaiAkhir : "-"}
                      </td>
                      <td className="border border-slate-400 px-2 py-1 text-center font-semibold">
                        {getPredikatHuruf(r.nilai?.nilaiAkhir)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>

            <div className="grid grid-cols-3 gap-3 text-xs border border-slate-300 rounded p-2.5 bg-slate-50 print:bg-white">
              <div>
                Rata-rata Kelas:{" "}
                <span className="font-bold">{mapelRekap.stats.rataRata ?? "-"}</span>
              </div>
              <div>
                Nilai Tertinggi:{" "}
                <span className="font-bold">{mapelRekap.stats.tertinggi ?? "-"}</span>
              </div>
              <div>
                Nilai Terendah:{" "}
                <span className="font-bold">{mapelRekap.stats.terendah ?? "-"}</span>
              </div>
            </div>
          </div>
        )}

        {/* MODE 2: LEGER NILAI KELAS (SEMUA MAPEL) */}
        {mode === "leger" && (
          <div className="mt-5 space-y-4">
            <div className="text-center">
              <h2 className="text-base font-bold uppercase underline">
                Leger Rekap Nilai Semua Mata Pelajaran
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Kelas {kelasInfo.nama} (Jenjang {kelasInfo.jenjang}) • {tahunAjaranLabel}
              </p>
            </div>

            <table className="w-full border-collapse border border-slate-400 text-[11px]">
              <thead>
                <tr className="bg-slate-100 text-slate-900">
                  <th className="border border-slate-400 px-1.5 py-1.5 text-center w-8">No</th>
                  <th className="border border-slate-400 px-1.5 py-1.5 text-left w-20">NIS</th>
                  <th className="border border-slate-400 px-2 py-1.5 text-left min-w-36">Nama Siswa</th>
                  {mapelList.map((m) => (
                    <th key={m.id} className="border border-slate-400 px-1.5 py-1.5 text-center" title={m.nama}>
                      {m.kode}
                    </th>
                  ))}
                  <th className="border border-slate-400 px-1.5 py-1.5 text-center font-bold bg-slate-200/70">
                    Jumlah
                  </th>
                  <th className="border border-slate-400 px-1.5 py-1.5 text-center font-bold bg-slate-200/70">
                    Rata-rata
                  </th>
                </tr>
              </thead>
              <tbody>
                {legerRows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={mapelList.length + 5}
                      className="border border-slate-400 px-3 py-4 text-center text-slate-500"
                    >
                      Belum ada siswa aktif di kelas ini.
                    </td>
                  </tr>
                ) : (
                  legerRows.map((row, idx) => (
                    <tr key={row.siswa.id}>
                      <td className="border border-slate-400 px-1.5 py-1 text-center">{idx + 1}</td>
                      <td className="border border-slate-400 px-1.5 py-1 font-mono">{row.siswa.nis}</td>
                      <td className="border border-slate-400 px-2 py-1 font-medium">{row.siswa.nama}</td>
                      {mapelList.map((m) => (
                        <td key={m.id} className="border border-slate-400 px-1.5 py-1 text-center">
                          {row.nilaiByMapel[m.id] ?? "-"}
                        </td>
                      ))}
                      <td className="border border-slate-400 px-1.5 py-1 text-center font-semibold">
                        {row.jumlah > 0 ? row.jumlah : "-"}
                      </td>
                      <td className="border border-slate-400 px-1.5 py-1 text-center font-bold">
                        {row.rataRata ?? "-"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>

            {mapelList.length > 0 && (
              <p className="text-[10px] text-slate-500">
                Keterangan Kode:{" "}
                {mapelList.map((m) => `${m.kode} = ${m.nama}`).join(" • ")}
              </p>
            )}
          </div>
        )}

        {/* MODE 3: RAPOR RINGKAS PER SISWA */}
        {mode === "rapor" && (
          <div className="mt-5 space-y-4">
            <div className="text-center">
              <h2 className="text-base font-bold uppercase underline">
                Laporan Capaian Nilai Siswa
              </h2>
            </div>

            {activeSiswa ? (
              <>
                <div className="grid grid-cols-2 gap-x-8 gap-y-1 text-xs border border-slate-300 rounded p-3 bg-slate-50/50 print:bg-white">
                  <div className="flex justify-between">
                    <span className="text-slate-600">Nama Peserta Didik</span>
                    <span className="font-bold">{activeSiswa.nama}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Kelas</span>
                    <span className="font-semibold">{kelasInfo.nama}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">NIS / NISN</span>
                    <span className="font-mono">
                      {activeSiswa.nis} / {activeSiswa.nisn}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Tahun Ajaran</span>
                    <span className="font-semibold">{tahunAjaranLabel}</span>
                  </div>
                </div>

                <table className="w-full border-collapse border border-slate-400 text-xs">
                  <thead>
                    <tr className="bg-slate-100 text-slate-900">
                      <th className="border border-slate-400 px-2 py-1.5 text-center w-9">No</th>
                      <th className="border border-slate-400 px-2 py-1.5 text-left">Mata Pelajaran</th>
                      <th className="border border-slate-400 px-2 py-1.5 text-center w-16">Formatif</th>
                      <th className="border border-slate-400 px-2 py-1.5 text-center w-16">Sumatif</th>
                      <th className="border border-slate-400 px-2 py-1.5 text-center w-14">STS</th>
                      <th className="border border-slate-400 px-2 py-1.5 text-center w-14">SAS</th>
                      <th className="border border-slate-400 px-2 py-1.5 text-center w-20">Nilai Akhir</th>
                      <th className="border border-slate-400 px-2 py-1.5 text-left w-36">Predikat</th>
                    </tr>
                  </thead>
                  <tbody>
                    {raporSiswaRows.map((item, idx) => (
                      <tr key={item.mapel.id}>
                        <td className="border border-slate-400 px-2 py-1 text-center">{idx + 1}</td>
                        <td className="border border-slate-400 px-2 py-1 font-medium">
                          {item.mapel.nama}
                        </td>
                        <td className="border border-slate-400 px-2 py-1 text-center">
                          {item.nilai?.rataFormatif ?? "-"}
                        </td>
                        <td className="border border-slate-400 px-2 py-1 text-center">
                          {item.nilai?.rataSumatifHarian ?? "-"}
                        </td>
                        <td className="border border-slate-400 px-2 py-1 text-center">
                          {item.nilai?.nilaiSTS ?? "-"}
                        </td>
                        <td className="border border-slate-400 px-2 py-1 text-center">
                          {item.nilai?.nilaiSAS ?? "-"}
                        </td>
                        <td className="border border-slate-400 px-2 py-1 text-center font-bold">
                          {item.nilai ? item.nilai.nilaiAkhir : "-"}
                        </td>
                        <td className="border border-slate-400 px-2 py-1">
                          {getPredikatDeskripsi(item.nilai?.nilaiAkhir)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </>
            ) : (
              <p className="text-center text-sm text-slate-500 py-6">
                Belum ada siswa aktif pada kelas ini.
              </p>
            )}
          </div>
        )}

        {/* Blok Tanda Tangan */}
        <footer className="mt-10 grid grid-cols-2 gap-8 text-xs text-slate-800 break-inside-avoid">
          <div className="text-center">
            {mode === "rapor" ? (
              <>
                <p>Mengetahui,</p>
                <p>Orang Tua / Wali Siswa</p>
                <div className="h-16" />
                <p className="font-semibold underline">( ........................................ )</p>
              </>
            ) : (
              <>
                <p>Mengetahui,</p>
                <p>Kepala {sysConfig.namaSekolah}</p>
                <div className="h-16" />
                <p className="font-semibold underline">( ........................................ )</p>
              </>
            )}
          </div>
          <div className="text-center">
            <p>
              {sysConfig.subjudul || "Jakarta"},{" "}
              <span className="font-medium">{tanggalCetakLabel}</span>
            </p>
            <p>{waliKelasNama ? `Wali Kelas ${kelasInfo.nama}` : "Guru Pengampu"}</p>
            <div className="h-16" />
            <p className="font-semibold underline">
              {waliKelasNama ?? guruPengampuNama}
            </p>
          </div>
        </footer>
      </div>
    </div>
  );
}
