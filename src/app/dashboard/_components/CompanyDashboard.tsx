"use client";

import React from "react";
import { Building2, Users, FileCheck2, CalendarClock } from "lucide-react";
import StatCard from "@/components/ui/StatCard";

export function CompanyDashboard() {
  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-xl md:text-2xl font-bold text-zinc-950 tracking-tight">
          Dasbor Pembimbing Perusahaan
        </h1>
        <p className="text-sm text-zinc-500">
          Kelola bimbingan, verifikasi absensi, jurnal harian, dan berikan penilaian siswa PKL di instansi Anda.
        </p>
      </div>

      {/* Grid Statistik */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Siswa Bimbingan"
          value="0 Siswa"
          icon={Users}
        />
        <StatCard
          title="Menunggu Validasi Absensi"
          value="0 Absen"
          icon={CalendarClock}
        />
        <StatCard
          title="Menunggu Validasi Jurnal"
          value="0 Laporan"
          icon={FileCheck2}
        />
        <StatCard
          title="Lokasi Cabang Aktif"
          value="0 Cabang"
          icon={Building2}
        />
      </div>

      <div className="rounded-lg border border-zinc-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col items-center justify-center py-8 text-center text-zinc-400">
          <Building2 size={48} className="text-zinc-300 mb-3" />
          <h3 className="font-bold text-zinc-700 mb-1">Selamat Datang di Portal Industri</h3>
          <p className="text-sm text-zinc-500 max-w-sm">
            Silakan pilih menu di sidebar kiri untuk mengelola data cabang, shifts, staff mentor, dan melakukan validasi harian siswa.
          </p>
        </div>
      </div>
    </div>
  );
}
