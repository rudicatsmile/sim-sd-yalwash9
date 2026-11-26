"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SelectField } from "@/components/ui/select-field";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";

interface SiswaOpt {
  id: string;
  nis: string;
  nama: string;
  kelasNama: string;
}

interface SuratOpt {
  id: string;
  nomorSurat: number;
  namaSurat: string;
  jumlahAyat: number;
  juzTerkait: string;
}

interface SetoranRow {
  id: string;
  tanggal: string;
  juz: number;
  ayatMulai: number;
  ayatBerhenti: number;
  musyrifNama: string;
  catatan: string | null;
  siswa: { nama: string };
  surat: { nomorSurat: number; namaSurat: string };
}

interface UjianSalihaRow {
  id: string;
  tanggal: string;
  juz: number;
  pengujiNama: string;
  tajwid: number;
  tahfiz: number;
  fashohah: number;
  kelancaran: number;
  nilaiTotal: number;
  statusLulus: "LULUS" | "TIDAK_LULUS";
  siswa: { nama: string };
}

interface PembelajaranTakhossusRow {
  id: string;
  tanggal: string;
  formatifHarian: number;
  sumatifHarian: number;
  progresBacaan: number;
  nilaiTotalPembelajaran: number;
  siswa: { nama: string };
}

interface UjianTakhossusRow {
  id: string;
  tanggal: string;
  hafalanSurat: number;
  hafalanDoa: number;
  materiTakhossus: number;
  nilaiTotal: number;
  statusLulus: "LULUS" | "TIDAK_LULUS";
  siswa: { nama: string };
}

export function KeagamaanManager({
  siswaList,
  suratList,
  defaultUserName,
  todayStr,
  initialSetoran,
  initialUjianSaliha,
  initialPembelajaran,
  initialUjianTakhossus,
  readOnly = false,
}: {
  siswaList: SiswaOpt[];
  suratList: SuratOpt[];
  defaultUserName: string;
  todayStr: string;
  initialSetoran: SetoranRow[];
  initialUjianSaliha: UjianSalihaRow[];
  initialPembelajaran: PembelajaranTakhossusRow[];
  initialUjianTakhossus: UjianTakhossusRow[];
  readOnly?: boolean;
}) {
  const [program, setProgram] = useState<"SALIHA" | "TAKHOSSUS">("SALIHA");
  const [mode, setMode] = useState<"INPUT_1" | "UJIAN">("INPUT_1");

  const [setoranList, setSetoranList] = useState(initialSetoran);
  const [ujianSalihaList, setUjianSalihaList] = useState(initialUjianSaliha);
  const [pembelajaranList, setPembelajaranList] = useState(initialPembelajaran);
  const [ujianTakhossusList, setUjianTakhossusList] = useState(initialUjianTakhossus);

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Setoran Saliha state
  const [sSiswaId, setSSiswaId] = useState(siswaList[0]?.id ?? "");
  const [sTanggal, setSTanggal] = useState(todayStr);
  const [sJuz, setSJuz] = useState("30");
  const [sSuratId, setSSuratId] = useState(
    suratList.find((s) => s.nomorSurat === 78)?.id ?? suratList[0]?.id ?? ""
  );
  const [sAyatMulai, setSAyatMulai] = useState("1");
  const [sAyatBerhenti, setSAyatBerhenti] = useState("10");
  const [sMusyrif, setSMusyrif] = useState(defaultUserName);
  const [sCatatan, setSCatatan] = useState("");

  // Ujian Saliha state
  const [usSiswaId, setUsSiswaId] = useState(siswaList[0]?.id ?? "");
  const [usTanggal, setUsTanggal] = useState(todayStr);
  const [usJuz, setUsJuz] = useState("30");
  const [usPenguji, setUsPenguji] = useState(defaultUserName);
  const [usTajwid, setUsTajwid] = useState("85");
  const [usTahfiz, setUsTahfiz] = useState("88");
  const [usFashohah, setUsFashohah] = useState("82");
  const [usKelancaran, setUsKelancaran] = useState("84");

  // Pembelajaran Takhossus state
  const [ptSiswaId, setPtSiswaId] = useState(siswaList[0]?.id ?? "");
  const [ptTanggal, setPtTanggal] = useState(todayStr);
  const [ptFormatif, setPtFormatif] = useState("85");
  const [ptSumatif, setPtSumatif] = useState("82");
  const [ptProgres, setPtProgres] = useState("88");

  // Ujian Takhossus state
  const [utSiswaId, setUtSiswaId] = useState(siswaList[0]?.id ?? "");
  const [utTanggal, setUtTanggal] = useState(todayStr);
  const [utSurat, setUtSurat] = useState("86");
  const [utDoa, setUtDoa] = useState("88");
  const [utMateri, setUtMateri] = useState("84");

  const selectedSurat = suratList.find((s) => s.id === sSuratId);

  async function refreshAll() {
    const [r1, r2, r3, r4] = await Promise.all([
      fetch("/api/keagamaan/saliha/setoran").then((r) => r.json()),
      fetch("/api/keagamaan/saliha/ujian").then((r) => r.json()),
      fetch("/api/keagamaan/takhossus/pembelajaran").then((r) => r.json()),
      fetch("/api/keagamaan/takhossus/ujian").then((r) => r.json()),
    ]);
    if (r1.data) {
      setSetoranList(
        r1.data.map((x: SetoranRow) => ({ ...x, tanggal: String(x.tanggal).slice(0, 10) }))
      );
    }
    if (r2.data) {
      setUjianSalihaList(
        r2.data.map((x: UjianSalihaRow) => ({ ...x, tanggal: String(x.tanggal).slice(0, 10) }))
      );
    }
    if (r3.data) {
      setPembelajaranList(
        r3.data.map((x: PembelajaranTakhossusRow) => ({
          ...x,
          tanggal: String(x.tanggal).slice(0, 10),
        }))
      );
    }
    if (r4.data) {
      setUjianTakhossusList(
        r4.data.map((x: UjianTakhossusRow) => ({
          ...x,
          tanggal: String(x.tanggal).slice(0, 10),
        }))
      );
    }
  }

  async function submitSetoran(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    const res = await fetch("/api/keagamaan/saliha/setoran", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        siswaId: sSiswaId,
        tanggal: sTanggal,
        juz: Number(sJuz),
        suratId: sSuratId,
        ayatMulai: Number(sAyatMulai),
        ayatBerhenti: Number(sAyatBerhenti),
        musyrifNama: sMusyrif,
        catatan: sCatatan.trim() || null,
      }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(json.error || "Gagal menyimpan setoran Saliha.");
      return;
    }
    setSuccess(
      `Setoran tersimpan. Progres: ${json.progresSummary?.suratTerakhir} ayat ${json.progresSummary?.ayatTerakhir}.`
    );
    setSCatatan("");
    await refreshAll();
  }

  async function submitUjianSaliha(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    const res = await fetch("/api/keagamaan/saliha/ujian", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        siswaId: usSiswaId,
        tanggal: usTanggal,
        juz: Number(usJuz),
        pengujiNama: usPenguji,
        tajwid: Number(usTajwid),
        tahfiz: Number(usTahfiz),
        fashohah: Number(usFashohah),
        kelancaran: Number(usKelancaran),
      }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(json.error || "Gagal menyimpan ujian tahfiz Saliha.");
      return;
    }
    setSuccess(
      `Ujian Saliha tersimpan: Nilai Total ${json.data.nilaiTotal} (${json.data.statusLulus}).`
    );
    await refreshAll();
  }

  async function submitPembelajaranTakhossus(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    const res = await fetch("/api/keagamaan/takhossus/pembelajaran", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        siswaId: ptSiswaId,
        tanggal: ptTanggal,
        formatifHarian: Number(ptFormatif),
        sumatifHarian: Number(ptSumatif),
        progresBacaan: Number(ptProgres),
      }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(json.error || "Gagal menyimpan nilai pembelajaran Takhossus.");
      return;
    }
    setSuccess(
      `Nilai pembelajaran Takhossus tersimpan: Total ${json.data.nilaiTotalPembelajaran}.`
    );
    await refreshAll();
  }

  async function submitUjianTakhossus(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    const res = await fetch("/api/keagamaan/takhossus/ujian", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        siswaId: utSiswaId,
        tanggal: utTanggal,
        hafalanSurat: Number(utSurat),
        hafalanDoa: Number(utDoa),
        materiTakhossus: Number(utMateri),
      }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(json.error || "Gagal menyimpan ujian Takhossus.");
      return;
    }
    setSuccess(
      `Ujian Takhossus tersimpan: Nilai Total ${json.data.nilaiTotal} (${json.data.statusLulus}).`
    );
    await refreshAll();
  }

  return (
    <div className="space-y-6">
      {readOnly && (
        <Alert variant="info">
          Mode Pantau Super Admin (Baca-Saja): menampilkan data setoran dan ujian keagamaan.
        </Alert>
      )}
      {error && <Alert variant="error">{error}</Alert>}
      {success && <Alert variant="success">{success}</Alert>}

      <Card>
        <CardHeader>
          <CardTitle>Pilih Program & Aktivitas (FR-KG-01)</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-4 items-center justify-between">
          <div className="flex gap-2">
            <Button
              type="button"
              variant={program === "SALIHA" ? "default" : "outline"}
              onClick={() => setProgram("SALIHA")}
            >
              Program Saliha
            </Button>
            <Button
              type="button"
              variant={program === "TAKHOSSUS" ? "default" : "outline"}
              onClick={() => setProgram("TAKHOSSUS")}
            >
              Program Takhossus
            </Button>
          </div>

          <div className="flex gap-2">
            <Button
              type="button"
              size="sm"
              variant={mode === "INPUT_1" ? "default" : "outline"}
              onClick={() => setMode("INPUT_1")}
            >
              {program === "SALIHA" ? "Setoran Hafalan" : "Nilai Pembelajaran"}
            </Button>
            <Button
              type="button"
              size="sm"
              variant={mode === "UJIAN" ? "default" : "outline"}
              onClick={() => setMode("UJIAN")}
            >
              Ujian {program === "SALIHA" ? "Tahfiz Saliha" : "Takhossus"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {program === "SALIHA" && mode === "INPUT_1" && (
        <div className="space-y-6">
          {!readOnly && (
          <Card>
            <CardHeader>
              <CardTitle>Input Setoran Saliha (FR-KG-02)</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={submitSetoran} className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div className="space-y-1">
                  <Label>Santri / Siswa *</Label>
                  <SelectField value={sSiswaId} onChange={(e) => setSSiswaId(e.target.value)}>
                    {siswaList.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.nama} ({s.kelasNama})
                      </option>
                    ))}
                  </SelectField>
                </div>

                <div className="space-y-1">
                  <Label>Tanggal *</Label>
                  <Input type="date" value={sTanggal} onChange={(e) => setSTanggal(e.target.value)} />
                </div>

                <div className="space-y-1">
                  <Label>Juz (1-30) *</Label>
                  <Input
                    type="number"
                    min={1}
                    max={30}
                    value={sJuz}
                    onChange={(e) => setSJuz(e.target.value)}
                  />
                </div>

                <div className="space-y-1">
                  <Label>Surat *</Label>
                  <SelectField value={sSuratId} onChange={(e) => setSSuratId(e.target.value)}>
                    {suratList.map((sr) => (
                      <option key={sr.id} value={sr.id}>
                        {sr.nomorSurat}. {sr.namaSurat} ({sr.jumlahAyat} ayat)
                      </option>
                    ))}
                  </SelectField>
                </div>

                <div className="space-y-1">
                  <Label>Ayat Mulai *</Label>
                  <Input
                    type="number"
                    min={1}
                    max={selectedSurat?.jumlahAyat ?? 286}
                    value={sAyatMulai}
                    onChange={(e) => setSAyatMulai(e.target.value)}
                  />
                </div>

                <div className="space-y-1">
                  <Label>Ayat Berhenti (maks {selectedSurat?.jumlahAyat ?? "-"}) *</Label>
                  <Input
                    type="number"
                    min={1}
                    max={selectedSurat?.jumlahAyat ?? 286}
                    value={sAyatBerhenti}
                    onChange={(e) => setSAyatBerhenti(e.target.value)}
                  />
                </div>

                <div className="space-y-1">
                  <Label>Musyrif *</Label>
                  <Input value={sMusyrif} onChange={(e) => setSMusyrif(e.target.value)} required />
                </div>

                <div className="space-y-1 sm:col-span-2">
                  <Label>Catatan</Label>
                  <Input
                    value={sCatatan}
                    onChange={(e) => setSCatatan(e.target.value)}
                    placeholder="Kelancaran, tajwid, atau catatan murojaah..."
                  />
                </div>

                <div className="sm:col-span-2 lg:col-span-3 flex justify-end">
                  <Button type="submit">Simpan Setoran Saliha</Button>
                </div>
              </form>
            </CardContent>
          </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle>Riwayat Setoran Saliha ({setoranList.length})</CardTitle>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b text-xs uppercase text-slate-500">
                    <th className="py-2 pr-3">Tanggal</th>
                    <th className="py-2 pr-3">Santri</th>
                    <th className="py-2 pr-3">Juz & Surat</th>
                    <th className="py-2 pr-3">Ayat</th>
                    <th className="py-2">Musyrif</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {setoranList.map((row) => (
                    <tr key={row.id}>
                      <td className="py-2 pr-3 font-mono text-xs">{row.tanggal}</td>
                      <td className="py-2 pr-3 font-medium">{row.siswa.nama}</td>
                      <td className="py-2 pr-3">
                        Juz {row.juz} • {row.surat.namaSurat}
                      </td>
                      <td className="py-2 pr-3">
                        {row.ayatMulai} - {row.ayatBerhenti}
                      </td>
                      <td className="py-2 text-xs text-slate-600">{row.musyrifNama}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </div>
      )}

      {program === "SALIHA" && mode === "UJIAN" && (
        <div className="space-y-6">
          {!readOnly && (
          <Card>
            <CardHeader>
              <CardTitle>Ujian Tahfiz Saliha (FR-KG-03)</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={submitUjianSaliha} className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="space-y-1">
                  <Label>Santri *</Label>
                  <SelectField value={usSiswaId} onChange={(e) => setUsSiswaId(e.target.value)}>
                    {siswaList.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.nama} ({s.kelasNama})
                      </option>
                    ))}
                  </SelectField>
                </div>
                <div className="space-y-1">
                  <Label>Tanggal *</Label>
                  <Input type="date" value={usTanggal} onChange={(e) => setUsTanggal(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label>Juz *</Label>
                  <Input type="number" min={1} max={30} value={usJuz} onChange={(e) => setUsJuz(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label>Penguji *</Label>
                  <Input value={usPenguji} onChange={(e) => setUsPenguji(e.target.value)} required />
                </div>
                <div className="space-y-1">
                  <Label>Nilai Tajwid (0-100)</Label>
                  <Input type="number" min={0} max={100} value={usTajwid} onChange={(e) => setUsTajwid(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label>Nilai Tahfiz (0-100)</Label>
                  <Input type="number" min={0} max={100} value={usTahfiz} onChange={(e) => setUsTahfiz(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label>Nilai Fashohah (0-100)</Label>
                  <Input type="number" min={0} max={100} value={usFashohah} onChange={(e) => setUsFashohah(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label>Nilai Kelancaran (0-100)</Label>
                  <Input type="number" min={0} max={100} value={usKelancaran} onChange={(e) => setUsKelancaran(e.target.value)} />
                </div>
                <div className="sm:col-span-2 lg:col-span-4 flex justify-end">
                  <Button type="submit">Hitung & Simpan Ujian Saliha</Button>
                </div>
              </form>
            </CardContent>
          </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle>Hasil Ujian Tahfiz Saliha ({ujianSalihaList.length})</CardTitle>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b text-xs uppercase text-slate-500">
                    <th className="py-2 pr-3">Tanggal</th>
                    <th className="py-2 pr-3">Santri</th>
                    <th className="py-2 pr-3">Juz</th>
                    <th className="py-2 pr-3">Nilai Total</th>
                    <th className="py-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {ujianSalihaList.map((u) => (
                    <tr key={u.id}>
                      <td className="py-2 pr-3 font-mono text-xs">{u.tanggal}</td>
                      <td className="py-2 pr-3 font-medium">{u.siswa.nama}</td>
                      <td className="py-2 pr-3">Juz {u.juz}</td>
                      <td className="py-2 pr-3 font-semibold">{u.nilaiTotal}</td>
                      <td className="py-2">
                        <Badge variant={u.statusLulus === "LULUS" ? "success" : "danger"}>
                          {u.statusLulus}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </div>
      )}

      {program === "TAKHOSSUS" && mode === "INPUT_1" && (
        <div className="space-y-6">
          {!readOnly && (
          <Card>
            <CardHeader>
              <CardTitle>Nilai Pembelajaran Takhossus (FR-KG-04)</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={submitPembelajaranTakhossus} className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
                <div className="space-y-1">
                  <Label>Santri *</Label>
                  <SelectField value={ptSiswaId} onChange={(e) => setPtSiswaId(e.target.value)}>
                    {siswaList.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.nama} ({s.kelasNama})
                      </option>
                    ))}
                  </SelectField>
                </div>
                <div className="space-y-1">
                  <Label>Tanggal *</Label>
                  <Input type="date" value={ptTanggal} onChange={(e) => setPtTanggal(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label>Formatif Harian</Label>
                  <Input type="number" min={0} max={100} value={ptFormatif} onChange={(e) => setPtFormatif(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label>Sumatif Harian</Label>
                  <Input type="number" min={0} max={100} value={ptSumatif} onChange={(e) => setPtSumatif(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label>Progres Bacaan</Label>
                  <Input type="number" min={0} max={100} value={ptProgres} onChange={(e) => setPtProgres(e.target.value)} />
                </div>
                <div className="sm:col-span-2 lg:col-span-5 flex justify-end">
                  <Button type="submit">Simpan Nilai Pembelajaran</Button>
                </div>
              </form>
            </CardContent>
          </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle>Riwayat Pembelajaran Takhossus ({pembelajaranList.length})</CardTitle>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b text-xs uppercase text-slate-500">
                    <th className="py-2 pr-3">Tanggal</th>
                    <th className="py-2 pr-3">Santri</th>
                    <th className="py-2 pr-3">Formatif / Sumatif / Bacaan</th>
                    <th className="py-2">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {pembelajaranList.map((p) => (
                    <tr key={p.id}>
                      <td className="py-2 pr-3 font-mono text-xs">{p.tanggal}</td>
                      <td className="py-2 pr-3 font-medium">{p.siswa.nama}</td>
                      <td className="py-2 pr-3">
                        {p.formatifHarian} / {p.sumatifHarian} / {p.progresBacaan}
                      </td>
                      <td className="py-2 font-semibold">{p.nilaiTotalPembelajaran}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </div>
      )}

      {program === "TAKHOSSUS" && mode === "UJIAN" && (
        <div className="space-y-6">
          {!readOnly && (
          <Card>
            <CardHeader>
              <CardTitle>Ujian Takhossus (FR-KG-05)</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={submitUjianTakhossus} className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
                <div className="space-y-1">
                  <Label>Santri *</Label>
                  <SelectField value={utSiswaId} onChange={(e) => setUtSiswaId(e.target.value)}>
                    {siswaList.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.nama} ({s.kelasNama})
                      </option>
                    ))}
                  </SelectField>
                </div>
                <div className="space-y-1">
                  <Label>Tanggal *</Label>
                  <Input type="date" value={utTanggal} onChange={(e) => setUtTanggal(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label>Hafalan Surat</Label>
                  <Input type="number" min={0} max={100} value={utSurat} onChange={(e) => setUtSurat(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label>Hafalan Doa</Label>
                  <Input type="number" min={0} max={100} value={utDoa} onChange={(e) => setUtDoa(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label>Materi Takhossus</Label>
                  <Input type="number" min={0} max={100} value={utMateri} onChange={(e) => setUtMateri(e.target.value)} />
                </div>
                <div className="sm:col-span-2 lg:col-span-5 flex justify-end">
                  <Button type="submit">Hitung & Simpan Ujian Takhossus</Button>
                </div>
              </form>
            </CardContent>
          </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle>Hasil Ujian Takhossus ({ujianTakhossusList.length})</CardTitle>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b text-xs uppercase text-slate-500">
                    <th className="py-2 pr-3">Tanggal</th>
                    <th className="py-2 pr-3">Santri</th>
                    <th className="py-2 pr-3">Nilai Total</th>
                    <th className="py-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {ujianTakhossusList.map((u) => (
                    <tr key={u.id}>
                      <td className="py-2 pr-3 font-mono text-xs">{u.tanggal}</td>
                      <td className="py-2 pr-3 font-medium">{u.siswa.nama}</td>
                      <td className="py-2 pr-3 font-semibold">{u.nilaiTotal}</td>
                      <td className="py-2">
                        <Badge variant={u.statusLulus === "LULUS" ? "success" : "danger"}>
                          {u.statusLulus}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
