"use client";

import React, { useEffect } from "react";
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
      <body className="bg-zinc-50 font-sans text-zinc-950 antialiased min-h-screen flex items-center justify-center p-6">
        <div className="rounded-2xl border border-zinc-200 bg-white p-8 shadow-sm max-w-md w-full text-center space-y-4">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-red-600 border border-red-100">
            <AlertTriangle size={28} />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-xl font-bold text-zinc-950">Kendala Sistem Utama</h2>
            <p className="text-sm text-zinc-500 leading-normal">
              Terjadi kesalahan fatal pada layout utama aplikasi. Silakan tekan tombol di bawah untuk memuat ulang halaman.
            </p>
          </div>
          <div className="pt-2 flex justify-center">
            <button
              type="button"
              onClick={() => reset()}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-zinc-900 text-white font-bold text-sm hover:bg-zinc-800 transition cursor-pointer"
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
