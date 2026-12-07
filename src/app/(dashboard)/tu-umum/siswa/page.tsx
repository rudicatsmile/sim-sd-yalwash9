import { requirePageRole } from "@/lib/rbac/guard";
import { prisma } from "@/lib/db/prisma";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { SiswaManager } from "@/components/tu/SiswaManager";
import { getActiveKelasOptionsForActiveTahun } from "@/lib/config/jenjang";

export const dynamic = "force-dynamic";

export default async function TuUmumSiswaPage() {
  const user = await requirePageRole(["TU_UMUM", "SUPER_ADMIN"]);

  const [siswaList, kelasList] = await Promise.all([
    prisma.siswa.findMany({
      include: { kelas: { select: { id: true, nama: true, jenjang: true } } },
      orderBy: [{ nama: "asc" }],
    }),
    getActiveKelasOptionsForActiveTahun({ sync: true }),
  ]);

  const serialized = siswaList.map((s) => ({
    ...s,
    tanggalLahir: s.tanggalLahir.toISOString().slice(0, 10),
  }));

  return (
    <DashboardShell user={user}>
      <div className="space-y-1">
        <h1 className="text-2xl font-bold text-slate-900">Data Siswa & Impor</h1>
        <p className="text-sm text-slate-600">
          Kelola data master siswa (NIS & NISN unik) dan impor CSV/Excel.
        </p>
      </div>
      <SiswaManager
        initialSiswa={serialized}
        kelasList={kelasList}
        readOnly={user.peran === "SUPER_ADMIN"}
      />
    </DashboardShell>
  );
}
