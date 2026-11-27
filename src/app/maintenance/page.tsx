import Link from "next/link";
import { redirect } from "next/navigation";
import { Wrench } from "lucide-react";
import { getPublicSystemConfig, getThemePreset } from "@/lib/config/system-config";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export default async function MaintenancePage() {
  const sysConfig = await getPublicSystemConfig();

  if (!sysConfig.maintenanceMode) {
    redirect("/");
  }

  const theme = getThemePreset(sysConfig.warnaTema);

  return (
    <div
      className={`min-h-screen flex items-center justify-center p-4 ${theme.loginBgClass}`}
    >
      <div className="w-full max-w-md space-y-4">
        <div className="text-center space-y-2">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-2xl bg-white p-2 shadow-sm border border-slate-200">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={sysConfig.logoUrl}
              alt={`Logo ${sysConfig.namaSekolah}`}
              className="h-full w-full object-contain"
            />
          </div>
          <h1 className="text-lg font-bold text-slate-900">{sysConfig.namaSekolah}</h1>
        </div>

        <Card>
          <CardHeader className="text-center">
            <div className="mx-auto mb-2 flex h-11 w-11 items-center justify-center rounded-full bg-amber-100 text-amber-700">
              <Wrench className="h-5 w-5" />
            </div>
            <CardTitle>Sistem Sedang Dalam Pemeliharaan</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-center">
            <p className="text-sm text-slate-600 leading-relaxed">
              {sysConfig.maintenanceMessage}
            </p>
            <div className="flex flex-col sm:flex-row gap-2 justify-center pt-1">
              <Button asChild variant="outline" size="sm">
                <Link href="/">Coba Muat Ulang</Link>
              </Button>
              <Button asChild size="sm">
                <Link href="/login?next=maintenance">Login Super Admin</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
