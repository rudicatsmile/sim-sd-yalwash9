import type { Metadata } from "next";
import "./globals.css";
import { getPublicSystemConfig } from "@/lib/config/system-config";
import { SystemConfigProvider } from "@/components/providers/SystemConfigProvider";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const cfg = await getPublicSystemConfig();
  return {
    title: `${cfg.namaAplikasi} - ${cfg.namaSekolah}`,
    description: `Aplikasi terpadu administrasi, akademik, keagamaan, keuangan, dan pantauan orang tua — ${cfg.namaSekolah}.`,
    icons: {
      icon: cfg.faviconUrl,
      shortcut: cfg.faviconUrl,
      apple: cfg.logoUrl,
    },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const config = await getPublicSystemConfig();

  return (
    <html lang="id">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        <SystemConfigProvider config={config}>{children}</SystemConfigProvider>
      </body>
    </html>
  );
}
