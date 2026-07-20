"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Terminal, ShieldAlert, ArrowRight } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

export default function Home() {
  const { isAuthenticated, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      router.replace("/dashboard");
    }
  }, [isLoading, isAuthenticated, router]);

  return (
    <div className="relative min-h-screen w-full flex items-center justify-center bg-zinc-950 overflow-hidden font-sans">
      
      {/* Latar belakang kisi dot-matrix premium */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#1f293710_1px,transparent_1px),linear-gradient(to_bottom,#1f293710_1px,transparent_1px)] bg-size-[24px_24px] mask-[radial-gradient(ellipse_60%_50%_at_50%_50%,#000_70%,transparent_100%)] pointer-events-none" />

      {/* Efek pendaran cahaya radial glow */}
      <div className="absolute -top-40 left-1/2 -translate-x-1/2 w-150 h-87.5 bg-zinc-800/10 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute -bottom-40 left-1/2 -translate-x-1/2 w-150 h-87.5 bg-zinc-900/20 rounded-full blur-[120px] pointer-events-none" />

      <main className="relative z-10 text-center max-w-3xl px-6 py-12 flex flex-col items-center space-y-6">
        
        {/* Label Status Pengembangan */}
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-zinc-800 bg-zinc-900/60 backdrop-blur-md text-[11px] font-bold text-zinc-400 uppercase tracking-widest animate-pulse">
          <ShieldAlert size={12} className="text-amber-500" />
          <span>Dalam Development</span>
        </div>

        {/* Judul Utama Premium */}
        <h1 className="text-2xl sm:text-3xl md:text-5xl font-extrabold text-white tracking-tight leading-tight select-none">
          Internity <br/> Jurnal & <span className="text-zinc-400">Absensi PKL Harian</span>
        </h1>

        {/* Paragraf Keterangan */}
        <p className="text-sm sm:text-base md:text-lg text-zinc-400 max-w-lg leading-relaxed">
          Sistem informasi digital terintegrasi untuk pelaporan aktivitas jurnal harian, pencatatan kehadiran presensi otomatis berbasis geolokasi, serta penilaian akhir PKL siswa secara real-time.
        </p>

        {/* Tombol Navigasi ke Login */}
        <div className="pt-4 w-full flex justify-center">
          <Link
            href="/login"
            className="group flex items-center gap-2 rounded-lg bg-white border border-zinc-200 px-5 py-3 text-xs md:text-sm font-bold text-zinc-950 hover:bg-zinc-100 hover:scale-[1.01] transition-all duration-200 shadow-md cursor-pointer select-none"
          >
            Masuk ke Portal Login
            <ArrowRight size={16} className="text-zinc-500 group-hover:translate-x-0.5 transition" />
          </Link>
        </div>

        {/* Info Tambahan di Footer */}
        <div className="pt-12 text-[10px] sm:text-xs text-zinc-600 flex items-center gap-1.5 font-medium select-none">
          <Terminal size={12} className="text-zinc-700" />
          <span>Sistem Informasi Praktek Kerja Lapangan SMK Negeri 1 Cibinong</span>
        </div>

      </main>

    </div>
  );
}
