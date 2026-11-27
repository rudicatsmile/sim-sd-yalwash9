import { redirect } from "next/navigation";
import { getSessionUserFromCookies, ROLE_HOME_PATH } from "@/lib/rbac/guard";
import { getPublicSystemConfig, getThemePreset } from "@/lib/config/system-config";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";
import { LoginForm } from "@/components/forms/LoginForm";

export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const params = await searchParams;
  const nextParam = params?.next;

  const [user, sysConfig] = await Promise.all([
    nextParam ? Promise.resolve(null) : getSessionUserFromCookies(),
    getPublicSystemConfig(),
  ]);

  if (user) {
    if (sysConfig.maintenanceMode && user.peran !== "SUPER_ADMIN") {
      redirect("/maintenance");
    }
    redirect(ROLE_HOME_PATH[user.peran]);
  }

  const theme = getThemePreset(sysConfig.warnaTema);

  return (
    <div
      className={`min-h-screen flex flex-col items-center justify-center p-4 ${theme.loginBgClass}`}
    >
      <div className="w-full max-w-md space-y-5">
        <div className="text-center space-y-2">
          <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-2xl bg-white/90 p-2 shadow-sm border border-slate-200/80">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={sysConfig.logoUrl}
              alt={`Logo ${sysConfig.namaSekolah}`}
              className="h-full w-full object-contain"
            />
          </div>
          <div className="space-y-0.5">
            <h1 className="text-xl font-bold text-slate-900">{sysConfig.namaAplikasi}</h1>
            <p className="text-sm font-semibold text-slate-700">{sysConfig.namaSekolah}</p>
            {sysConfig.subjudul && (
              <p className="text-xs text-slate-500">{sysConfig.subjudul}</p>
            )}
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Masuk ke Akun</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {sysConfig.maintenanceMode && (
              <Alert variant="warning">
                <strong>Mode Pemeliharaan Aktif:</strong> {sysConfig.maintenanceMessage} (Sementara
                hanya Super Admin yang dapat masuk).
              </Alert>
            )}
            {nextParam === "session_expired" && (
              <Alert variant="warning">
                Sesi login Anda tidak ditemukan atau telah berakhir. Silakan masuk kembali.
              </Alert>
            )}
            <LoginForm />
          </CardContent>
        </Card>

        <div className="text-center space-y-1 text-xs text-slate-500">
          <p>{sysConfig.teksFooter}</p>
          {(sysConfig.alamat || sysConfig.telepon) && (
            <p className="text-[11px] text-slate-400">
              {[sysConfig.alamat, sysConfig.telepon].filter(Boolean).join(" • ")}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
