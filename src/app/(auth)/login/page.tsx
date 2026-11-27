import { redirect } from "next/navigation";
import { getSessionUserFromCookies, ROLE_HOME_PATH } from "@/lib/rbac/guard";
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

  // Jangan auto-redirect jika diarahkan karena sesi tidak valid / kadaluarsa (mencegah redirect loop)
  const user = nextParam ? null : await getSessionUserFromCookies();
  if (user) {
    redirect(ROLE_HOME_PATH[user.peran]);
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-emerald-50 via-slate-50 to-slate-100 p-4">
      <div className="w-full max-w-md space-y-4">
        <div className="text-center space-y-1">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-700 text-white text-lg font-bold shadow">
            SY
          </div>
          <h1 className="text-xl font-bold text-slate-900">Sistem Informasi Sekolah</h1>
          <p className="text-sm text-slate-600">SMP Yalwash 9</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Masuk ke Akun</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {nextParam === "session_expired" && (
              <Alert variant="warning">
                Sesi login Anda tidak ditemukan atau telah berakhir. Silakan masuk kembali.
              </Alert>
            )}
            <LoginForm />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
