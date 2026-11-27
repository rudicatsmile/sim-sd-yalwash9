import { requirePageRole } from "@/lib/rbac/guard";
import { DashboardShell } from "@/components/layout/DashboardShell";
import {
  ensureSystemConfigTable,
  getFreshPublicSystemConfig,
} from "@/lib/config/system-config";
import { SystemConfigManager } from "@/components/admin/SystemConfigManager";

export const dynamic = "force-dynamic";

export default async function SuperAdminSystemConfigPage() {
  const user = await requirePageRole(["SUPER_ADMIN"]);
  await ensureSystemConfigTable();
  const initialConfig = await getFreshPublicSystemConfig();

  return (
    <DashboardShell user={user}>
      <div className="space-y-1">
        <h1 className="text-2xl font-bold text-slate-900">Konfigurasi Sistem & Branding</h1>
        <p className="text-sm text-slate-600">
          Kelola logo sekolah, favicon, identitas portal, profil kop sekolah, warna tema, dan mode
          pemeliharaan. Seluruh perubahan dicatat di AuditLog.
        </p>
      </div>

      <SystemConfigManager initialConfig={initialConfig} />
    </DashboardShell>
  );
}
