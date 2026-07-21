"use client";

import React, { useEffect } from "react";
import { AlertTriangle, RefreshCw, Home } from "lucide-react";
import Link from "next/link";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Log unexpected runtime errors
    console.error("Global Application Error:", error);
  }, [error]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-zinc-50 p-6 text-center animate-in fade-in duration-200">
      <div className="mx-auto max-w-md space-y-6 rounded-2xl bg-white p-8 border border-zinc-200 shadow-md">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-red-50 text-red-600 border border-red-100">
          <AlertTriangle size={32} />
        </div>

        <div className="space-y-2">
          <h2 className="text-xl font-extrabold text-zinc-900 tracking-tight">
            Terjadi Gangguan Aplikasi
          </h2>
          <p className="text-xs text-zinc-500 leading-relaxed">
            Maaf, aplikasi mengalami kendala saat memuat halaman ini. Silakan coba muat ulang atau kembali ke halaman utama.
          </p>
          {error?.message && (
            <div className="mt-3 rounded-md bg-zinc-100 p-2.5 text-[11px] font-mono text-zinc-600 border border-zinc-200 truncate">
              {error.message}
            </div>
          )}
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <button
            onClick={() => reset()}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-xs font-bold text-white hover:bg-zinc-800 transition cursor-pointer shadow-sm"
          >
            <RefreshCw size={14} />
            Coba Muat Ulang
          </button>
          
          <Link
            href="/dashboard"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-lg border border-zinc-300 bg-white px-4 py-2.5 text-xs font-bold text-zinc-700 hover:bg-zinc-50 transition cursor-pointer"
          >
            <Home size={14} />
            Ke Dasbor
          </Link>
        </div>
      </div>
    </div>
  );
}
