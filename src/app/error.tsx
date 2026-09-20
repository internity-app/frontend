"use client";

import { useEffect } from "react";
import Button from "@/components/ui/Button";
import { AlertTriangle, RefreshCw } from "lucide-react";

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Unhandled runtime error:", error);
  }, [error]);

  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center p-6 text-center">
      <div className="rounded-lg border border-slate-200 bg-white p-8 shadow-sm max-w-md w-full space-y-4">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-600/10 text-red-600 border border-red-600/20">
          <AlertTriangle size={28} />
        </div>
        <div className="space-y-1.5">
          <h2 className="text-xl font-bold text-navy-internity">Terjadi Kesalahan Sistem</h2>
          <p className="text-sm text-slate-500 leading-normal">
            Aplikasi mengalami kendala saat memuat halaman ini. Silakan coba muat ulang atau hubungi administrator.
          </p>
          {error.message && (
            <p className="text-xs font-mono text-slate-500 bg-slate-50 p-2 rounded border border-slate-200 mt-2 truncate">
              {error.message}
            </p>
          )}
        </div>
        <div className="pt-2 flex justify-center gap-3">
          <Button
            type="button"
            variant="teal-internity"
            size="md"
            onClick={() => reset()}
            className="flex items-center gap-2 cursor-pointer"
          >
            <RefreshCw size={16} />
            Coba Lagi
          </Button>
        </div>
      </div>
    </div>
  );
}
