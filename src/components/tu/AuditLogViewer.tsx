"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface AuditRow {
  id: string;
  aksi: string;
  entitas: string;
  entitasId: string;
  nilaiSebelum: unknown;
  nilaiSesudah: unknown;
  waktu: string;
  user: { id: string; username: string; nama: string; peran: string } | null;
}

export function AuditLogViewer({ initialLogs }: { initialLogs: AuditRow[] }) {
  const [logs, setLogs] = useState(initialLogs);
  const [entitas, setEntitas] = useState("");
  const [aksi, setAksi] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleFilter(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (entitas.trim()) qs.set("entitas", entitas.trim());
      if (aksi.trim()) qs.set("aksi", aksi.trim());
      const res = await fetch(`/api/admin/audit-log?${qs.toString()}`);
      const json = await res.json();
      if (res.ok && json.data) {
        setLogs(json.data);
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Filter Jejak Audit</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleFilter} className="grid grid-cols-1 gap-3 sm:grid-cols-3 items-end">
            <div className="space-y-1">
              <Label>Entitas</Label>
              <Input
                placeholder="User, Tabungan, Pembayaran, Absensi..."
                value={entitas}
                onChange={(e) => setEntitas(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label>Aksi</Label>
              <Input
                placeholder="CREATE, UPDATE, VALIDATE, LOCK..."
                value={aksi}
                onChange={(e) => setAksi(e.target.value)}
              />
            </div>
            <Button type="submit" disabled={loading}>
              {loading ? "Memuat..." : "Terapkan Filter"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Riwayat AuditLog ({logs.length})</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 max-h-[600px] overflow-auto">
          {logs.length === 0 ? (
            <p className="text-sm text-slate-500">Belum ada catatan audit sesuai filter.</p>
          ) : (
            logs.map((a) => (
              <div
                key={a.id}
                className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs space-y-1"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="default">{a.aksi}</Badge>
                    <Badge variant="secondary">{a.entitas}</Badge>
                    <span className="font-semibold text-slate-900">
                      {a.user ? `${a.user.nama} (${a.user.peran})` : "Sistem"}
                    </span>
                  </div>
                  <span className="font-mono text-slate-500">
                    {new Date(a.waktu).toLocaleString("id-ID")}
                  </span>
                </div>
                <p className="font-mono text-slate-600 break-all">ID Entitas: {a.entitasId}</p>
                {a.nilaiSebelum !== null && a.nilaiSebelum !== undefined && (
                  <p className="font-mono text-slate-600 break-all">
                    Sebelum: {JSON.stringify(a.nilaiSebelum)}
                  </p>
                )}
                {a.nilaiSesudah !== null && a.nilaiSesudah !== undefined && (
                  <p className="font-mono text-slate-700 break-all">
                    Sesudah: {JSON.stringify(a.nilaiSesudah)}
                  </p>
                )}
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
