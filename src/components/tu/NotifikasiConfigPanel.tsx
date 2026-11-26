"use client";

import React, { useState } from "react";
import type { NotifikasiConfigValues } from "@/lib/queue/whatsapp-queue";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";

export function NotifikasiConfigPanel({
  initialConfig,
}: {
  initialConfig: NotifikasiConfigValues;
}) {
  const [cfg, setCfg] = useState(initialConfig);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    const res = await fetch("/api/konfigurasi/notifikasi", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(cfg),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(json.error || "Gagal menyimpan konfigurasi notifikasi.");
      return;
    }
    setSuccess("Konfigurasi pemicu & retry WhatsApp berhasil disimpan.");
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Konfigurasi Pemicu & Retry WhatsApp (FR-WA-04 / FR-WA-06)</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSave} className="space-y-4">
          {error && <Alert variant="error">{error}</Alert>}
          {success && <Alert variant="success">{success}</Alert>}

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3 text-sm">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={cfg.triggerTugasBuat}
                onChange={(e) => setCfg({ ...cfg, triggerTugasBuat: e.target.checked })}
              />
              Pemicu Tugas Dibuat
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={cfg.triggerTugasUbah}
                onChange={(e) => setCfg({ ...cfg, triggerTugasUbah: e.target.checked })}
              />
              Pemicu Tugas Diperbarui
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={cfg.triggerAbsensi}
                onChange={(e) => setCfg({ ...cfg, triggerAbsensi: e.target.checked })}
              />
              Pemicu Absensi (Opsional)
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={cfg.triggerPembayaran}
                onChange={(e) => setCfg({ ...cfg, triggerPembayaran: e.target.checked })}
              />
              Pemicu Pembayaran (Opsional)
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={cfg.triggerJurnal}
                onChange={(e) => setCfg({ ...cfg, triggerJurnal: e.target.checked })}
              />
              Pemicu Jurnal (Opsional)
            </label>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1">
              <Label>Nama Template WhatsApp Terdaftar</Label>
              <Input
                value={cfg.waTemplateName}
                onChange={(e) => setCfg({ ...cfg, waTemplateName: e.target.value })}
              />
            </div>
            <div className="space-y-1">
              <Label>Batas Maksimum Percobaan Retry</Label>
              <Input
                type="number"
                min={1}
                max={10}
                value={cfg.maxRetries}
                onChange={(e) => setCfg({ ...cfg, maxRetries: Number(e.target.value) })}
              />
            </div>
          </div>

          <Button type="submit" size="sm">
            Simpan Konfigurasi WhatsApp
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
