"use client";

import React from "react";
import { GraduationCap, Users, Building2, CalendarRange } from "lucide-react";
import StatCard from "@/components/ui/StatCard";

export function SchoolDashboard() {
  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-xl md:text-2xl font-bold text-zinc-950 tracking-tight">
          Dasbor Manajemen Sekolah
        </h1>
        <p className="text-sm text-zinc-500">
          Selamat datang di platform Internity. Monitor seluruh progress, penempatan, dan rekapitulasi penilaian PKL siswa.
        </p>
      </div>

      {/* Grid Statistik */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Siswa Aktif"
          value="0 Siswa"
          icon={Users}
        />
        <StatCard
          title="Mitra Perusahaan DUDI"
          value="0 Mitra"
          icon={Building2}
        />
        <StatCard
          title="Tahun Ajaran Aktif"
          value="-"
          icon={CalendarRange}
        />
        <StatCard
          title="Sudah Lulus PKL"
          value="0 Alumni"
          icon={GraduationCap}
        />
      </div>

      <div className="rounded-lg border border-zinc-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col items-center justify-center py-8 text-center text-zinc-400">
          <GraduationCap size={48} className="text-zinc-300 mb-3" />
          <h3 className="font-bold text-zinc-700 mb-1">Selamat Datang di Portal Sekolah</h3>
          <p className="text-sm text-zinc-500 max-w-sm">
            Semua data master akademik, penempatan siswa, serta pengisian nilai sidang dan persetujuan sertifikat dapat diproses melalui portal ini.
          </p>
        </div>
      </div>
    </div>
  );
}
