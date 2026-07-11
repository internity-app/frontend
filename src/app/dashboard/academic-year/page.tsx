"use client";

import React from "react";
import { Calendar, CalendarCheck2, Database, Users, AlertCircle } from "lucide-react";

export default function AcademicYearPage() {
  return (
    <div className="space-y-8">
      
      {/* Header section */}
      <div>
        <h1 className="text-2xl font-bold text-zinc-950 tracking-tight">Tahun Ajaran</h1>
        <p className="text-xs text-zinc-500 mt-1">
          Informasi periode tahun ajaran aktif untuk melacak status bimbingan dan penugasan PKL siswa per angkatan.
        </p>
      </div>

      {/* Top statistics summary cards (Static placeholders) */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        
        {/* Active Year Card */}
        <div className="rounded-lg border border-zinc-200 bg-white p-6 shadow-sm flex items-center justify-between">
          <div className="space-y-1.5">
            <span className="text-[10px] font-semibold text-zinc-500 uppercase tracking-wider block">
              Tahun Ajaran Aktif
            </span>
            <p className="text-xl font-bold text-zinc-950">-</p>
            <span className="text-[10px] text-zinc-400 font-medium">Menunggu sinkronisasi</span>
          </div>
          <div className="rounded-md bg-zinc-50 border border-zinc-100 p-3 text-zinc-950">
            <CalendarCheck2 size={22} />
          </div>
        </div>

        {/* Total Registered Years Card */}
        <div className="rounded-lg border border-zinc-200 bg-white p-6 shadow-sm flex items-center justify-between">
          <div className="space-y-1.5">
            <span className="text-[10px] font-semibold text-zinc-500 uppercase tracking-wider block">
              Total Tahun Ajaran
            </span>
            <p className="text-xl font-bold text-zinc-950">0 Angkatan</p>
            <span className="text-[10px] text-zinc-400 block">Belum ada data</span>
          </div>
          <div className="rounded-md bg-zinc-50 border border-zinc-100 p-3 text-zinc-950">
            <Calendar size={22} />
          </div>
        </div>

        {/* Student Count Card */}
        <div className="rounded-lg border border-zinc-200 bg-white p-6 shadow-sm flex items-center justify-between">
          <div className="space-y-1.5">
            <span className="text-[10px] font-semibold text-zinc-500 uppercase tracking-wider block">
              Siswa Terdaftar
            </span>
            <p className="text-xl font-bold text-zinc-950">0 Siswa</p>
            <span className="text-[10px] text-zinc-400 block">Belum ada data</span>
          </div>
          <div className="rounded-md bg-zinc-50 border border-zinc-100 p-3 text-zinc-950">
            <Users size={22} />
          </div>
        </div>

        {/* Sync Status Card */}
        <div className="rounded-lg border border-zinc-200 bg-white p-6 shadow-sm flex items-center justify-between">
          <div className="space-y-1.5">
            <span className="text-[10px] font-semibold text-zinc-500 uppercase tracking-wider block">
              Sinkronisasi Dapodik
            </span>
            <p className="text-xl font-bold text-zinc-950">Offline</p>
            <span className="text-[10px] text-zinc-400 block">Hubungkan API untuk sinkronisasi</span>
          </div>
          <div className="rounded-md bg-zinc-50 border border-zinc-100 p-3 text-zinc-950">
            <Database size={22} />
          </div>
        </div>

      </div>

      {/* Main Plain Information Panel */}
      <div className="rounded-lg border border-zinc-200 bg-white p-8 shadow-sm flex flex-col items-center justify-center text-center space-y-4">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-zinc-50 border border-zinc-100 text-zinc-400">
          <Calendar size={32} strokeWidth={1.5} />
        </div>
        <div className="max-w-md space-y-1.5">
          <h3 className="text-sm font-bold text-zinc-900">Modul Tahun Ajaran Belum Aktif</h3>
          <p className="text-xs text-zinc-500 leading-relaxed">
            Daftar Tahun Ajaran saat ini belum tersedia karena endpoint modul ini belum diaktifkan pada server backend. Data akan terintegrasi secara otomatis setelah endpoint backend diaktifkan oleh tim pengembang.
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-md bg-zinc-50 border border-zinc-250/60 px-4 py-2.5 text-[10px] font-medium text-zinc-650 max-w-sm">
          <AlertCircle size={14} className="shrink-0 text-zinc-400" />
          <span>Pengaturan perizinan akademik akan dibuka setelah database disinkronkan.</span>
        </div>
      </div>

    </div>
  );
}
