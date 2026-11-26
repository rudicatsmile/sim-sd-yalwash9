import { requirePageRole } from "@/lib/rbac/guard";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function KeagamaanPage() {
  const user = await requirePageRole(["TIM_KEAGAMAAN"]);
  return (
    <DashboardShell user={user}>
      <h1 className="text-2xl font-bold text-slate-900">Dashboard Tim Keagamaan</h1>
      <Card>
        <CardHeader>
          <CardTitle>Program Saliha & Takhossus</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-slate-600">
            Fondasi autentikasi dan RBAC Fase 1 aktif. Modul setoran, ujian tahfiz, dan nilai pembelajaran akan diaktifkan pada Fase 4.
          </p>
        </CardContent>
      </Card>
    </DashboardShell>
  );
}
