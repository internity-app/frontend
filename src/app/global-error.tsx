"use client";

import { useEffect } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Root layout error:", error);
  }, [error]);

  return (
    <html lang="id">
      <body className="bg-slate-50 font-sans text-navy-internity antialiased min-h-screen flex items-center justify-center p-6">
        <div className="rounded-lg border border-slate-200 bg-white p-8 shadow-sm max-w-md w-full text-center space-y-4">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-600/10 text-red-600 border border-red-600/20">
            <AlertTriangle size={28} />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-xl font-bold text-navy-internity">Kendala Sistem Utama</h2>
            <p className="text-sm text-slate-500 leading-normal">
              Terjadi kesalahan fatal pada layout utama aplikasi. Silakan tekan tombol di bawah untuk memuat ulang halaman.
            </p>
          </div>
          <div className="pt-2 flex justify-center">
            <button
              type="button"
              onClick={() => reset()}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-navy-internity text-white font-bold text-sm hover:opacity-90 transition cursor-pointer"
            >
              <RefreshCw size={16} />
              Muat Ulang Aplikasi
            </button>
          </div>
        </div>
      </body>
    </html>
  );
}
