import { requirePageRole } from "@/lib/rbac/guard";
import { getKriteriaTahfiz } from "@/lib/calculators/tahfiz";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { KriteriaTahfizManager } from "@/components/tu/KriteriaTahfizManager";

export default async function TuTahfizKriteriaPage() {
  const user = await requirePageRole(["TU_UMUM", "SUPER_ADMIN"]);
  const [saliha, takhossus] = await Promise.all([
    getKriteriaTahfiz("SALIHA"),
    getKriteriaTahfiz("TAKHOSSUS"),
  ]);

  return (
    <DashboardShell user={user}>
      <div className="space-y-1">
        <h1 className="text-2xl font-bold text-slate-900">Kriteria Kelulusan Tahfiz</h1>
        <p className="text-sm text-slate-600">
          Atur bobot komponen dan batas nilai minimum kelulusan program Saliha dan Takhossus.
        </p>
      </div>
      <KriteriaTahfizManager initialSaliha={saliha} initialTakhossus={takhossus} />
    </DashboardShell>
  );
}
