"use client";

import React, { useEffect } from "react";
import { AlertTriangle, RefreshCw, LogIn } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Application error:", error);
  }, [error]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
      <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-md border border-slate-200 text-center space-y-4">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-100 text-red-600">
          <AlertTriangle className="h-6 w-6" />
        </div>

        <div className="space-y-1">
          <h2 className="text-lg font-bold text-slate-900">Terjadi Kendala Memuat Halaman</h2>
          <p className="text-xs text-slate-500">
            Sistem mendeteksi kesalahan saat memproses data. Silakan coba muat ulang atau masuk kembali.
          </p>
        </div>

        {error?.message && (
          <div className="rounded-md bg-slate-100 p-3 text-left">
            <p className="text-[11px] font-mono text-slate-700 break-all">{error.message}</p>
          </div>
        )}

        <div className="flex justify-center gap-2 pt-2">
          <Button variant="outline" size="sm" onClick={() => (window.location.href = "/login")}>
            <LogIn className="h-3.5 w-3.5 mr-1" />
            Ke Halaman Login
          </Button>
          <Button size="sm" onClick={() => reset()} className="bg-blue-600 hover:bg-blue-700">
            <RefreshCw className="h-3.5 w-3.5 mr-1" />
            Coba Lagi
          </Button>
        </div>
      </div>
    </div>
  );
}
