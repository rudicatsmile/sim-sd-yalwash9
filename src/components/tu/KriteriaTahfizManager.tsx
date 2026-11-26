"use client";

import React, { useState } from "react";
import type { SalihaKriteria, TakhossusKriteria } from "@/lib/calculators/tahfiz";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";

export function KriteriaTahfizManager({
  initialSaliha,
  initialTakhossus,
}: {
  initialSaliha: SalihaKriteria;
  initialTakhossus: TakhossusKriteria;
}) {
  const [saliha, setSaliha] = useState(initialSaliha);
  const [takhossus, setTakhossus] = useState(initialTakhossus);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function saveSaliha(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    const res = await fetch("/api/konfigurasi/tahfiz", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ program: "SALIHA", ...saliha }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(json.error || "Gagal menyimpan kriteria Saliha.");
      return;
    }
    setSuccess("Kriteria kelulusan Program Saliha berhasil diperbarui.");
  }

  async function saveTakhossus(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    const res = await fetch("/api/konfigurasi/tahfiz", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ program: "TAKHOSSUS", ...takhossus }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(json.error || "Gagal menyimpan kriteria Takhossus.");
      return;
    }
    setSuccess("Kriteria kelulusan Program Takhossus berhasil diperbarui.");
  }

  return (
    <div className="space-y-6">
      {error && <Alert variant="error">{error}</Alert>}
      {success && <Alert variant="success">{success}</Alert>}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Kriteria Kelulusan Saliha (FR-KG-03)</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={saveSaliha} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label>Bobot Tajwid (%)</Label>
                  <Input
                    type="number"
                    value={saliha.bobotTajwid}
                    onChange={(e) => setSaliha({ ...saliha, bobotTajwid: Number(e.target.value) })}
                  />
                </div>
                <div className="space-y-1">
                  <Label>Bobot Tahfiz (%)</Label>
                  <Input
                    type="number"
                    value={saliha.bobotTahfiz}
                    onChange={(e) => setSaliha({ ...saliha, bobotTahfiz: Number(e.target.value) })}
                  />
                </div>
                <div className="space-y-1">
                  <Label>Bobot Fashohah (%)</Label>
                  <Input
                    type="number"
                    value={saliha.bobotFashohah}
                    onChange={(e) => setSaliha({ ...saliha, bobotFashohah: Number(e.target.value) })}
                  />
                </div>
                <div className="space-y-1">
                  <Label>Bobot Kelancaran (%)</Label>
                  <Input
                    type="number"
                    value={saliha.bobotKelancaran}
                    onChange={(e) =>
                      setSaliha({ ...saliha, bobotKelancaran: Number(e.target.value) })
                    }
                  />
                </div>
              </div>
              <div className="space-y-1">
                <Label>Nilai Total Minimum Lulus</Label>
                <Input
                  type="number"
                  value={saliha.nilaiMinimumLulus}
                  onChange={(e) =>
                    setSaliha({ ...saliha, nilaiMinimumLulus: Number(e.target.value) })
                  }
                />
              </div>
              <Button type="submit" size="sm">
                Simpan Kriteria Saliha
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Kriteria Kelulusan Takhossus (FR-KG-05)</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={saveTakhossus} className="space-y-3">
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1">
                  <Label>Hafalan Surat (%)</Label>
                  <Input
                    type="number"
                    value={takhossus.bobotHafalanSurat}
                    onChange={(e) =>
                      setTakhossus({ ...takhossus, bobotHafalanSurat: Number(e.target.value) })
                    }
                  />
                </div>
                <div className="space-y-1">
                  <Label>Hafalan Doa (%)</Label>
                  <Input
                    type="number"
                    value={takhossus.bobotHafalanDoa}
                    onChange={(e) =>
                      setTakhossus({ ...takhossus, bobotHafalanDoa: Number(e.target.value) })
                    }
                  />
                </div>
                <div className="space-y-1">
                  <Label>Materi (%)</Label>
                  <Input
                    type="number"
                    value={takhossus.bobotMateriTakhossus}
                    onChange={(e) =>
                      setTakhossus({
                        ...takhossus,
                        bobotMateriTakhossus: Number(e.target.value),
                      })
                    }
                  />
                </div>
              </div>
              <div className="space-y-1">
                <Label>Nilai Total Minimum Lulus</Label>
                <Input
                  type="number"
                  value={takhossus.nilaiMinimumLulus}
                  onChange={(e) =>
                    setTakhossus({ ...takhossus, nilaiMinimumLulus: Number(e.target.value) })
                  }
                />
              </div>
              <Button type="submit" size="sm">
                Simpan Kriteria Takhossus
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
