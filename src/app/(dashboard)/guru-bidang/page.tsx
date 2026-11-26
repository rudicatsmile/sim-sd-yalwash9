import Link from "next/link";
import { requirePageRole } from "@/lib/rbac/guard";
import { prisma } from "@/lib/db/prisma";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default async function GuruBidangPage() {
  const user = await requirePageRole(["GURU_BIDANG", "SUPER_ADMIN"]);
  const jadwal = await prisma.jadwalMapel.findMany({
    where: user.peran === "SUPER_ADMIN" ? undefined : { guruId: user.id },
    include: { mapel: true, kelas: true },
    orderBy: [{ hari: "asc" }, { jamMulai: "asc" }],
  });

  return (
    <DashboardShell user={user}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Dashboard Guru Bidang</h1>
          <p className="text-sm text-slate-600">
            Mapel dan kelas yang ditugaskan kepada Anda (FR-GB-01).
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline">
            <Link href="/guru-bidang/tugas-jurnal">Kelola Tugas & Jurnal</Link>
          </Button>
          <Button asChild>
            <Link href="/guru-bidang/penilaian">Input Penilaian & Rekap</Link>
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Jadwal & Mapel yang Diampu</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {jadwal.length === 0 ? (
            <p className="text-sm text-slate-500">Belum ada jadwal mapel yang ditugaskan.</p>
          ) : (
            jadwal.map((j) => (
              <div
                key={j.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 p-3 text-sm"
              >
                <span className="font-semibold text-slate-900">
                  {j.mapel.nama} — Kelas {j.kelas.nama}
                </span>
                <span className="text-slate-600">
                  {j.hari}, {j.jamMulai} - {j.jamSelesai}
                </span>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </DashboardShell>
  );
}
