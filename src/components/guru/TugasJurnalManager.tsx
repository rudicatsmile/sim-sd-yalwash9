"use client";

import React, { useEffect, useRef, useState } from "react";
import { Trash2 } from "lucide-react";
import { canUserDeleteTugasOrJurnal } from "@/lib/rbac/tugas-jurnal-auth";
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
}

interface TugasRow {
  id: string;
  judul: string;
  tenggat: string;
  instruksi: string;
  mediaKey: string | null;
  mediaName: string | null;
  pembuatId?: string;
  pembuat?: { id: string; nama: string } | null;
  kelas: { id: string; nama: string; waliKelasId?: string | null };
  mapel: { id: string; nama: string };
  notifikasi?: Array<{
    id: string;
    status: string;
    nomorTujuan: string;
    lastError: string | null;
  }>;
}

interface JurnalRow {
  id: string;
  tanggal: string;
  bab: string;
  kegiatan: string;
  kejadianLuarBiasa: string | null;
  pembuatId?: string;
  pembuat?: { id: string; nama: string } | null;
  kelas: { id: string; nama: string; waliKelasId?: string | null };
  mapel: { id: string; nama: string };
}

export function TugasJurnalManager({
  allowedPairs,
  initialTugas,
  initialJurnal,
  todayStr,
  currentUserId,
  currentUserRole,
  readOnly = false,
}: {
  allowedPairs: PairOption[];
  initialTugas: TugasRow[];
  initialJurnal: JurnalRow[];
  todayStr: string;
  currentUserId?: string;
  currentUserRole?: string;
  readOnly?: boolean;
}) {
  const [tugasList, setTugasList] = useState(initialTugas);
  const [jurnalList, setJurnalList] = useState(initialJurnal);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [deletingTugasId, setDeletingTugasId] = useState<string | null>(null);
  const [deletingJurnalId, setDeletingJurnalId] = useState<string | null>(null);
  const feedbackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (error || success) {
      feedbackRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, [error, success]);

  // Tugas state
  const [tPairIdx, setTPairIdx] = useState("0");
  const [judul, setJudul] = useState("");
  const [tenggat, setTenggat] = useState(`${todayStr}T23:59`);
  const [instruksi, setInstruksi] = useState("");
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [submittingTugas, setSubmittingTugas] = useState(false);

  // Jurnal state
  const [jPairIdx, setJPairIdx] = useState("0");
  const [jTanggal, setJTanggal] = useState(todayStr);
  const [bab, setBab] = useState("");
  const [kegiatan, setKegiatan] = useState("");
  const [kejadianLuarBiasa, setKejadianLuarBiasa] = useState("");
  const [submittingJurnal, setSubmittingJurnal] = useState(false);

  async function refreshAll() {
    const [rT, rJ] = await Promise.all([
      fetch("/api/tugas").then((r) => r.json()),
      fetch("/api/jurnal").then((r) => r.json()),
    ]);
    if (rT.data) setTugasList(rT.data);
    if (rJ.data) {
      setJurnalList(
        rJ.data.map((j: JurnalRow) => ({ ...j, tanggal: String(j.tanggal).slice(0, 10) }))
      );
    }
  }

  async function handleCreateTugas(e: React.FormEvent) {
    e.preventDefault();
    const pair = allowedPairs[Number(tPairIdx)];
    if (!pair) {
      setError("Belum ada kelas & mata pelajaran yang ditugaskan.");
      return;
    }
    setError(null);
    setSuccess(null);
    setSubmittingTugas(true);
    try {
      const fd = new FormData();
      fd.append("kelasId", pair.kelasId);
      fd.append("mapelId", pair.mapelId);
      fd.append("judul", judul);
      fd.append("tenggat", tenggat);
      fd.append("instruksi", instruksi);
      if (mediaFile) {
        fd.append("media", mediaFile);
      }

      const res = await fetch("/api/tugas", { method: "POST", body: fd });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json.error || "Gagal menyimpan tugas.");
        return;
      }
      setJudul("");
      setInstruksi("");
      setMediaFile(null);
      const waInfo = json.notifikasi
        ? ` Antrean WA dibuat untuk ${json.notifikasi.createdCount} wali.`
        : "";
      setSuccess(`Tugas "${json.data.judul}" berhasil disimpan.${waInfo}`);
      await refreshAll();
    } finally {
      setSubmittingTugas(false);
    }
  }

  async function handleCreateJurnal(e: React.FormEvent) {
    e.preventDefault();
    const pair = allowedPairs[Number(jPairIdx)];
    if (!pair) {
      setError("Belum ada kelas & mata pelajaran yang ditugaskan.");
      return;
    }
    setError(null);
    setSuccess(null);
    setSubmittingJurnal(true);
    try {
      const res = await fetch("/api/jurnal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kelasId: pair.kelasId,
          mapelId: pair.mapelId,
          tanggal: jTanggal,
          bab,
          kegiatan,
          kejadianLuarBiasa: kejadianLuarBiasa.trim() || null,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json.error || "Gagal menyimpan jurnal mengajar.");
        return;
      }
      setBab("");
      setKegiatan("");
      setKejadianLuarBiasa("");
      setSuccess("Jurnal mengajar berhasil disimpan.");
      await refreshAll();
    } finally {
      setSubmittingJurnal(false);
    }
  }

  async function handleDeleteTugas(t: TugasRow) {
    const ownerId = t.pembuatId ?? t.pembuat?.id;
    const creatorHint =
      t.pembuat?.nama && ownerId !== currentUserId ? `\nDibuat oleh: ${t.pembuat.nama}` : "";
    const fileHint = t.mediaKey ? "\nBerkas lampiran juga akan dihapus." : "";
    if (!window.confirm(`Yakin ingin menghapus tugas "${t.judul}"?${creatorHint}${fileHint}`)) {
      return;
    }

    setError(null);
    setSuccess(null);
    setDeletingTugasId(t.id);
    try {
      const res = await fetch(`/api/tugas/${t.id}`, { method: "DELETE" });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json.error || "Gagal menghapus tugas.");
        return;
      }
      setSuccess(`Tugas "${t.judul}" berhasil dihapus.`);
      await refreshAll();
    } finally {
      setDeletingTugasId(null);
    }
  }

  async function handleDeleteJurnal(j: JurnalRow) {
    const ownerId = j.pembuatId ?? j.pembuat?.id;
    const creatorHint =
      j.pembuat?.nama && ownerId !== currentUserId ? `\nDicatat oleh: ${j.pembuat.nama}` : "";
    if (
      !window.confirm(
        `Yakin ingin menghapus jurnal "${j.bab}" (${j.tanggal})?${creatorHint}`
      )
    ) {
      return;
    }

    setError(null);
    setSuccess(null);
    setDeletingJurnalId(j.id);
    try {
      const res = await fetch(`/api/jurnal/${j.id}`, { method: "DELETE" });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json.error || "Gagal menghapus jurnal mengajar.");
        return;
      }
      setSuccess(`Jurnal "${j.bab}" (${j.tanggal}) berhasil dihapus.`);
      await refreshAll();
    } finally {
      setDeletingJurnalId(null);
    }
  }

  return (
    <div className="space-y-6">
      {readOnly && (
        <Alert variant="info">
          Mode Pantau Super Admin (Baca-Saja): menampilkan seluruh tugas kelas dan jurnal mengajar.
        </Alert>
      )}
      <div ref={feedbackRef} className="space-y-2">
        {error && <Alert variant="error">{error}</Alert>}
        {success && <Alert variant="success">{success}</Alert>}
      </div>

      {!readOnly && (allowedPairs.length === 0 ? (
        <Alert variant="warning">
          Belum ada kelas dan mata pelajaran yang ditugaskan ke akun Anda. Hubungi TU Umum.
        </Alert>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Buat Tugas Baru (FR-GK-04 / FR-GB-02)</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCreateTugas} className="space-y-3">
                <div className="space-y-1">
                  <Label>Kelas & Mata Pelajaran *</Label>
                  <SelectField value={tPairIdx} onChange={(e) => setTPairIdx(e.target.value)}>
                    {allowedPairs.map((p, idx) => (
                      <option key={`${p.kelasId}-${p.mapelId}`} value={String(idx)}>
                        Kelas {p.kelasNama} — {p.mapelNama}
                      </option>
                    ))}
                  </SelectField>
                </div>

                <div className="space-y-1">
                  <Label>Judul Tugas *</Label>
                  <Input
                    value={judul}
                    onChange={(e) => setJudul(e.target.value)}
                    placeholder="Contoh: Latihan Pecahan Bab 2"
                    required
                  />
                </div>

                <div className="space-y-1">
                  <Label>Tenggat Pengumpulan *</Label>
                  <Input
                    type="datetime-local"
                    value={tenggat}
                    onChange={(e) => setTenggat(e.target.value)}
                    required
                  />
                </div>

                <div className="space-y-1">
                  <Label>Instruksi *</Label>
                  <textarea
                    rows={3}
                    className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                    value={instruksi}
                    onChange={(e) => setInstruksi(e.target.value)}
                    placeholder="Tuliskan instruksi pengerjaan tugas..."
                    required
                  />
                </div>

                <div className="space-y-1">
                  <Label>Media / Dokumen Lampiran (Opsional, maks. 10 MB)</Label>
                  <Input
                    type="file"
                    onChange={(e) => setMediaFile(e.target.files?.[0] ?? null)}
                  />
                </div>

                <Button type="submit" disabled={submittingTugas}>
                  {submittingTugas ? "Menyimpan..." : "Simpan Tugas"}
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Input Jurnal Mengajar (FR-GK-05 / FR-GB-02)</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCreateJurnal} className="space-y-3">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label>Kelas & Mapel *</Label>
                    <SelectField value={jPairIdx} onChange={(e) => setJPairIdx(e.target.value)}>
                      {allowedPairs.map((p, idx) => (
                        <option key={`${p.kelasId}-${p.mapelId}`} value={String(idx)}>
                          Kelas {p.kelasNama} — {p.mapelNama}
                        </option>
                      ))}
                    </SelectField>
                  </div>
                  <div className="space-y-1">
                    <Label>Tanggal *</Label>
                    <Input
                      type="date"
                      value={jTanggal}
                      onChange={(e) => setJTanggal(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <Label>Bab / Materi *</Label>
                  <Input
                    value={bab}
                    onChange={(e) => setBab(e.target.value)}
                    placeholder="Contoh: Bab 2 Aljabar Linear"
                    required
                  />
                </div>

                <div className="space-y-1">
                  <Label>Kegiatan Mengajar *</Label>
                  <textarea
                    rows={3}
                    className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                    value={kegiatan}
                    onChange={(e) => setKegiatan(e.target.value)}
                    placeholder="Uraikan kegiatan pembelajaran..."
                    required
                  />
                </div>

                <div className="space-y-1">
                  <Label>Kejadian Luar Biasa (Opsional)</Label>
                  <Input
                    value={kejadianLuarBiasa}
                    onChange={(e) => setKejadianLuarBiasa(e.target.value)}
                    placeholder="Catatan khusus kelas/siswa bila ada"
                  />
                </div>

                <Button type="submit" disabled={submittingJurnal}>
                  {submittingJurnal ? "Menyimpan..." : "Simpan Jurnal"}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      ))}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Daftar Tugas ({tugasList.length})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {tugasList.length === 0 ? (
              <p className="text-sm text-slate-500">Belum ada tugas tersimpan.</p>
            ) : (
              tugasList.map((t) => {
                const canDelete = canUserDeleteTugasOrJurnal({
                  userId: currentUserId,
                  userRole: currentUserRole,
                  pembuatId: t.pembuatId ?? t.pembuat?.id,
                  kelasWaliId: t.kelas.waliKelasId,
                  readOnly,
                });

                return (
                <div key={t.id} className="rounded-lg border border-slate-200 p-3 space-y-1.5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-0.5">
                      <p className="font-semibold text-slate-900">{t.judul}</p>
                      {t.pembuat?.nama && (
                        <p className="text-[11px] text-slate-500">Dibuat oleh: {t.pembuat.nama}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Badge variant="secondary">
                        {t.kelas.nama} • {t.mapel.nama}
                      </Badge>
                      {canDelete && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          disabled={deletingTugasId === t.id}
                          onClick={() => handleDeleteTugas(t)}
                          className="h-7 px-2 text-xs text-red-600 hover:bg-red-50 hover:text-red-700"
                          title="Hapus Tugas"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      )}
                    </div>
                  </div>
                  <p className="text-xs text-slate-600">{t.instruksi}</p>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 pt-1">
                    <span>Tenggat: {new Date(t.tenggat).toLocaleString("id-ID")}</span>
                    {t.mediaKey && (
                      <a
                        href={`/api/files/${t.mediaKey}`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-emerald-700 font-medium hover:underline"
                      >
                        Unduh: {t.mediaName || "Lampiran"}
                      </a>
                    )}
                  </div>
                  {t.notifikasi && t.notifikasi.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-100 text-xs">
                      {t.notifikasi.map((n) => (
                        <span key={n.id} className="inline-flex items-center gap-1">
                          <Badge
                            variant={
                              n.status === "TERKIRIM"
                                ? "success"
                                : n.status === "GAGAL"
                                  ? "danger"
                                  : "warning"
                            }
                          >
                            WA {n.nomorTujuan}: {n.status}
                          </Badge>
                          {n.status === "GAGAL" && (
                            <button
                              type="button"
                              className="text-emerald-700 underline cursor-pointer"
                              onClick={async () => {
                                await fetch(`/api/notifikasi/${n.id}/retry`, { method: "POST" });
                                await refreshAll();
                              }}
                            >
                              Kirim Ulang
                            </button>
                          )}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                );
              })
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Riwayat Jurnal Mengajar ({jurnalList.length})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {jurnalList.length === 0 ? (
              <p className="text-sm text-slate-500">Belum ada jurnal tersimpan.</p>
            ) : (
              jurnalList.map((j) => {
                const canDelete = canUserDeleteTugasOrJurnal({
                  userId: currentUserId,
                  userRole: currentUserRole,
                  pembuatId: j.pembuatId ?? j.pembuat?.id,
                  kelasWaliId: j.kelas.waliKelasId,
                  readOnly,
                });

                return (
                <div key={j.id} className="rounded-lg border border-slate-200 p-3 space-y-1">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-0.5">
                      <p className="font-semibold text-slate-900">{j.bab}</p>
                      {j.pembuat?.nama && (
                        <p className="text-[11px] text-slate-500">Dicatat oleh: {j.pembuat.nama}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Badge variant="secondary">
                        {j.tanggal} • {j.kelas.nama} ({j.mapel.nama})
                      </Badge>
                      {canDelete && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          disabled={deletingJurnalId === j.id}
                          onClick={() => handleDeleteJurnal(j)}
                          className="h-7 px-2 text-xs text-red-600 hover:bg-red-50 hover:text-red-700"
                          title="Hapus Jurnal Mengajar"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      )}
                    </div>
                  </div>
                  <p className="text-xs text-slate-600">{j.kegiatan}</p>
                  {j.kejadianLuarBiasa && (
                    <p className="text-xs text-amber-800 bg-amber-50 rounded px-2 py-1">
                      Kejadian khusus: {j.kejadianLuarBiasa}
                    </p>
                  )}
                </div>
                );
              })
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
