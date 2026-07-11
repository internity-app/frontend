"use client";

import React from "react";
import { useAuth } from "@/context/AuthContext";
import { 
  Users, 
  CheckCircle, 
  FileWarning, 
  AlertCircle, 
  TrendingUp, 
  Star,
  FileText
} from "lucide-react";

export default function DashboardPage() {
  const { user } = useAuth();

  // Stats cards initialized to neutral placeholder states (no dummy data)
  const stats = [
    { name: "Siswa PKL Aktif", value: "0 Siswa", change: "Tidak ada penempatan aktif", icon: Users },
    { name: "Persentase Hadir", value: "0.0%", change: "Belum ada data absensi", icon: CheckCircle },
    { name: "Persentase Izin", value: "0.0%", change: "Belum ada data izin", icon: FileWarning },
    { name: "Laporan Pending", value: "0 Jurnal", change: "Semua jurnal telah ditinjau", icon: AlertCircle },
  ];

  return (
    <div className="space-y-8">
      
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold text-zinc-950 tracking-tight">
          Selamat datang kembali, {user?.full_name || "Pengguna"}
        </h1>
        <p className="text-xs text-zinc-500 mt-1">
          Berikut adalah ringkasan monitoring aktivitas PKL Anda hari ini.
        </p>
      </div>

      {/* Grid 1: Card Metrics (4 Columns) */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div 
              key={stat.name} 
              className="rounded-lg border border-zinc-200 bg-white p-6 shadow-sm flex items-center justify-between"
            >
              <div className="space-y-2">
                <span className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">{stat.name}</span>
                <p className="text-2xl font-bold text-zinc-900">{stat.value}</p>
                <span className="text-[10px] text-zinc-400 block">{stat.change}</span>
              </div>
              <div className="rounded-md bg-zinc-50 border border-zinc-100 p-3 text-zinc-950">
                <Icon size={24} />
              </div>
            </div>
          );
        })}
      </div>

      {/* Grid 2: Tables / Clean Empty States */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        
        {/* Left Column: Industry Rankings (Col-span 7) */}
        <div className="rounded-lg border border-zinc-200 bg-white p-6 shadow-sm lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <TrendingUp className="text-zinc-500" size={18} />
              <h3 className="text-sm font-bold text-zinc-950">Peringkat Kemitraan Industri</h3>
            </div>
            <span className="text-[10px] text-zinc-400">Diperbarui berkala</span>
          </div>
          
          {/* Empty State Table */}
          <div className="flex flex-col items-center justify-center py-12 border border-dashed border-zinc-200 rounded-lg bg-zinc-50/30">
            <TrendingUp size={36} className="text-zinc-300 stroke-[1.5]" />
            <p className="text-xs font-semibold text-zinc-800 mt-2">Belum Ada Data Mitra</p>
            <p className="text-[10px] text-zinc-400 mt-0.5">Daftar kemitraan industri akan muncul setelah penempatan aktif.</p>
          </div>
        </div>

        {/* Right Column: Pending Reports (Col-span 5) */}
        <div className="rounded-lg border border-zinc-200 bg-white p-6 shadow-sm lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertCircle className="text-zinc-500" size={18} />
              <h3 className="text-sm font-bold text-zinc-950">Jurnal Belum Divalidasi</h3>
            </div>
            <span className="rounded border border-zinc-200 bg-zinc-100 px-2 py-0.5 text-[10px] font-semibold text-zinc-700">
              Antrean
            </span>
          </div>

          {/* Empty State List */}
          <div className="flex flex-col items-center justify-center py-12 border border-dashed border-zinc-200 rounded-lg bg-zinc-50/30">
            <FileText size={36} className="text-zinc-300 stroke-[1.5]" />
            <p className="text-xs font-semibold text-zinc-800 mt-2">Antrean Jurnal Kosong</p>
            <p className="text-[10px] text-zinc-400 mt-0.5">Semua laporan jurnal harian siswa telah divalidasi oleh pembimbing.</p>
          </div>
        </div>

      </div>

      {/* Grid 3: Feedback Metrics Summary */}
      <div className="rounded-lg border border-zinc-200 bg-white p-6 shadow-sm space-y-5">
        <div className="flex items-center gap-2">
          <Star className="text-zinc-500" size={18} />
          <h3 className="text-sm font-bold text-zinc-950">Ringkasan Evaluasi Feedback</h3>
        </div>

        {/* Empty State Grid */}
        <div className="flex flex-col items-center justify-center py-12 border border-dashed border-zinc-200 rounded-lg bg-zinc-50/30">
          <Star size={36} className="text-zinc-300 stroke-[1.5]" />
          <p className="text-xs font-semibold text-zinc-800 mt-2">Belum Ada Feedback Pengguna</p>
          <p className="text-[10px] text-zinc-400 mt-0.5">Skor rating evaluasi kuesioner akan terkalkulasi secara berkala.</p>
        </div>
      </div>

    </div>
  );
}
