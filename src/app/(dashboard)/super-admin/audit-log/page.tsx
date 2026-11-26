import { requirePageRole } from "@/lib/rbac/guard";
import { prisma } from "@/lib/db/prisma";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { AuditLogViewer } from "@/components/tu/AuditLogViewer";

export default async function SuperAdminAuditLogPage() {
  const user = await requirePageRole(["SUPER_ADMIN"]);

  const logs = await prisma.auditLog.findMany({
    include: {
      user: { select: { id: true, username: true, nama: true, peran: true } },
    },
    orderBy: [{ waktu: "desc" }],
    take: 100,
  });

  return (
    <DashboardShell user={user}>
      <div className="space-y-1">
        <h1 className="text-2xl font-bold text-slate-900">AuditLog Sistem</h1>
        <p className="text-sm text-slate-600">
          Catatan lengkap aktivitas perubahan akun, tabungan, pembayaran, konfigurasi bobot, dan penguncian nilai.
        </p>
      </div>
      <AuditLogViewer
        initialLogs={logs.map((l) => ({
          ...l,
          waktu: l.waktu.toISOString(),
        }))}
      />
    </DashboardShell>
  );
}
