import { requirePageRole } from "@/lib/rbac/guard";
import { prisma } from "@/lib/db/prisma";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";

export default async function OrangTuaPage() {
  const user = await requirePageRole(["ORANG_TUA"]);

  const relasi = await prisma.relasiWaliSiswa.findMany({
    where: { userId: user.id },
    include: {
      siswa: {
        include: { kelas: true },
      },
    },
  });

  return (
    <DashboardShell user={user}>
      <h1 className="text-2xl font-bold text-slate-900">Dashboard Orang Tua / Wali</h1>

      {relasi.length === 0 ? (
        <Alert variant="warning">
          Akun Anda belum terhubung dengan data siswa mana pun. Silakan hubungi TU Umum untuk menautkan akun ke putra/putri Anda.
        </Alert>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {relasi.map((r) => (
            <Card key={r.id}>
              <CardHeader>
                <CardTitle>{r.siswa.nama}</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-slate-600 space-y-1">
                <p>NIS / NISN: {r.siswa.nis} / {r.siswa.nisn}</p>
                <p>Kelas: {r.siswa.kelas?.nama ?? "Belum ditentukan"}</p>
                <p>Hubungan Wali: {r.hubungan}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <p className="text-xs text-slate-500">
        Dashboard Orang Tua bersifat baca-saja. Ringkasan nilai, hafalan, tugas, jurnal, tabungan, dan pembayaran tervalidasi akan lengkap pada Fase 5.
      </p>
    </DashboardShell>
  );
}
