"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert } from "@/components/ui/alert";

export interface NotifikasiRow {
  id: string;
  nomorTujuan: string;
  persetujuanSnapshot: boolean;
  messageId: string | null;
  status: "MENUNGGU" | "TERKIRIM" | "GAGAL" | "DIABAIKAN_TANPA_IZIN";
  jumlahPercobaan: number;
  lastError: string | null;
  dikirimPada: string | null;
  createdAt: string;
  tugas: { id: string; judul: string } | null;
  siswa: { id: string; nama: string } | null;
  penerimaUser: { id: string; nama: string } | null;
}

export function NotifikasiMonitor({ initialList }: { initialList: NotifikasiRow[] }) {
  const [list, setList] = useState(initialList);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function refresh() {
    const res = await fetch("/api/notifikasi");
    const json = await res.json();
    if (res.ok && json.data) {
      setList(json.data);
    }
  }

  async function handleRetry(id: string) {
    setError(null);
    setSuccess(null);
    const res = await fetch(`/api/notifikasi/${id}/retry`, { method: "POST" });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(json.error || "Gagal mengirim ulang notifikasi.");
    } else {
      setSuccess(`Pengiriman ulang diproses (${json.mode}, status: ${json.status}).`);
    }
    await refresh();
  }

  const badgeVariant = (st: NotifikasiRow["status"]) => {
    if (st === "TERKIRIM") return "success";
    if (st === "MENUNGGU") return "warning";
    if (st === "GAGAL") return "danger";
    return "secondary";
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Status Antrean Notifikasi WhatsApp ({list.length})</CardTitle>
        <Button variant="outline" size="sm" onClick={refresh}>
          Segarkan
        </Button>
      </CardHeader>
      <CardContent className="space-y-4">
        {error && <Alert variant="error">{error}</Alert>}
        {success && <Alert variant="success">{success}</Alert>}

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b text-slate-500 uppercase">
                <th className="py-2 pr-3">Tugas / Siswa</th>
                <th className="py-2 pr-3">Penerima & Nomor</th>
                <th className="py-2 pr-3">Status</th>
                <th className="py-2 pr-3">Message ID / Percobaan</th>
                <th className="py-2">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {list.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-5 text-center text-slate-500">
                    Belum ada log notifikasi WhatsApp.
                  </td>
                </tr>
              ) : (
                list.map((n) => (
                  <tr key={n.id}>
                    <td className="py-2 pr-3">
                      <p className="font-medium text-slate-900">{n.tugas?.judul ?? "-"}</p>
                      <p className="text-slate-500">{n.siswa?.nama ?? "-"}</p>
                    </td>
                    <td className="py-2 pr-3">
                      <p>{n.penerimaUser?.nama ?? "-"}</p>
                      <p className="font-mono text-slate-500">{n.nomorTujuan}</p>
                    </td>
                    <td className="py-2 pr-3 space-y-1">
                      <Badge variant={badgeVariant(n.status)}>{n.status}</Badge>
                      {n.lastError && <p className="text-red-600 max-w-xs">{n.lastError}</p>}
                    </td>
                    <td className="py-2 pr-3 font-mono">
                      <p>{n.messageId || "-"}</p>
                      <p className="text-slate-500">Percobaan: {n.jumlahPercobaan}</p>
                    </td>
                    <td className="py-2">
                      {(n.status === "GAGAL" || n.status === "MENUNGGU") &&
                        n.persetujuanSnapshot && (
                          <Button size="sm" variant="outline" onClick={() => handleRetry(n.id)}>
                            Kirim Ulang
                          </Button>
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
  );
}
