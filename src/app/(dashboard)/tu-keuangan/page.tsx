import { requirePageRole } from "@/lib/rbac/guard";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function TuKeuanganPage() {
  const user = await requirePageRole(["TU_KEUANGAN"]);
  return (
    <DashboardShell user={user}>
      <h1 className="text-2xl font-bold text-slate-900">Dashboard TU Keuangan</h1>
      <Card>
        <CardHeader>
          <CardTitle>Modul Pembayaran SPP & Daftar Ulang</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-slate-600">
            Fondasi autentikasi dan RBAC Fase 1 aktif. Modul pencatatan dan validasi pembayaran akan diaktifkan pada Fase 2.
          </p>
        </CardContent>
      </Card>
    </DashboardShell>
  );
}
