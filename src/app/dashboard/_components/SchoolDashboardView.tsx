"use client";

import React, { useState, useEffect } from "react";
import { 
  Users, 
  ArrowRight, 
  ShieldCheck, 
  UserCheck, 
  RefreshCw,
  TrendingUp,
  Award,
  BookOpen
} from "lucide-react";
import StatCard from "@/components/ui/StatCard";
import Link from "next/link";
import { 
  Table, 
  TableHeader, 
  TableBody, 
  TableRow, 
  TableHead, 
  TableCell 
} from "@/components/ui/Table";
import { api } from "@/lib/api";

interface SchoolDashboardViewProps {
  user: Record<string, any> | null;
  hasRole: (role: string) => boolean;
  hasPermission: (perm: string) => boolean;
  authLoading: boolean;
}

export default function SchoolDashboardView({ user, hasRole, authLoading }: SchoolDashboardViewProps) {
  const [dashboardData, setDashboardData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (authLoading) return;

    let isMounted = true;
    const fetchDashboardData = async () => {
      try {
        setIsLoading(true);
        const dashboardRes = await api.get("/v1/dashboard");
        if (!isMounted) return;
        setDashboardData(dashboardRes.data?.data || dashboardRes.data || null);
      } catch (err) {
        console.error("Failed to load school dashboard data:", err);
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    fetchDashboardData();

    return () => {
      isMounted = false;
    };
  }, [authLoading, user]);

  if (authLoading || isLoading) {
    return (
      <div className="flex h-[50vh] flex-col items-center justify-center space-y-3">
        <RefreshCw size={32} className="text-primary animate-spin" />
        <span className="text-sm font-bold text-zinc-500">Memuat data dasbor sekolah...</span>
      </div>
    );
  }

  const primaryRole = user?.roles && user.roles.length > 0
    ? (typeof user.roles[0] === "string" ? user.roles[0] : (user.roles[0] as any).name)
    : "Peran Pengguna";

  const isSuperAdmin = hasRole("Super Admin");
  const isHubin = hasRole("Hubin");
  const isPembimbingSekolah = hasRole("Pembimbing Sekolah");

  const placementsByMajor: any[] = dashboardData?.placements_by_major || [];
  const attendanceRate = dashboardData?.overall_attendance_rate ?? 100.0;
  const supervisionCount = dashboardData?.supervision?.assigned_placements ?? 0;

  const totalPlacementsCount = placementsByMajor.reduce((acc, m) => acc + (Number(m.count) || 0), 0);

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Welcome Banner Card */}
      <div className="relative overflow-hidden rounded-xl bg-linear-to-r from-primary to-zinc-900 p-6 md:p-8 text-white shadow-md">
        <div className="relative z-10 max-w-2xl space-y-4">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-secondary/20 border border-secondary/30 text-secondary text-[10px] font-bold uppercase tracking-wider">
            <ShieldCheck size={12} />
            <span>Sektor PKL Sekolah</span>
          </div>
          <div className="space-y-1">
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">
              Selamat datang kembali, {user?.full_name || "Pengguna"}
            </h1>
            <p className="text-xs md:text-sm text-zinc-300 leading-relaxed">
              Anda masuk sebagai <span className="font-semibold text-white">{primaryRole}</span>. Kelola dan pantau pelaporan jurnal, presensi geofence, dan rekapitulasi nilai prakerin dalam satu portal terintegrasi.
            </p>
          </div>
        </div>
        <div className="absolute -right-16 -top-16 h-48 w-48 rounded-full bg-secondary/10 blur-xl pointer-events-none"></div>
        <div className="absolute -right-32 -bottom-32 h-64 w-64 rounded-full bg-primary/20 blur-2xl pointer-events-none"></div>
      </div>

      {/* Stats Cards Overview from GET /v1/dashboard */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard 
          title="Tingkat Kehadiran Presensi" 
          value={`${attendanceRate}%`} 
          icon={TrendingUp} 
          scopeNote="Rasio Presensi Geofence"
        />
        <StatCard 
          title="Total Penempatan Magang" 
          value={`${totalPlacementsCount} Penempatan`} 
          icon={UserCheck} 
          scopeNote="Seluruh Jurusan Binaan"
        />
        {isPembimbingSekolah ? (
          <StatCard 
            title="Siswa Bimbingan Anda" 
            value={`${supervisionCount} Siswa`} 
            icon={Users} 
            scopeNote="Pembimbing Sekolah"
          />
        ) : (
          <StatCard 
            title="Program Kehalian (Jurusan)" 
            value={`${placementsByMajor.length} Jurusan`} 
            icon={BookOpen} 
            scopeNote="Jurusan Magang Aktif"
          />
        )}
      </div>

      {/* Quick Actions Links */}
      <div className="space-y-3 pt-2">
        <h2 className="text-base md:text-lg font-bold text-zinc-900 tracking-tight">Aksi Cepat & Navigasi Operasional Sekolah</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {(isSuperAdmin || isHubin) && (
            <Link href="/dashboard/placements/create" className="group block rounded-lg border border-zinc-200 bg-white p-5 hover:border-primary hover:shadow-md transition duration-200 cursor-pointer">
              <div className="flex items-center justify-between">
                <span className="font-bold text-zinc-900 group-hover:text-primary transition text-sm">Plotting Siswa Baru</span>
                <ArrowRight size={16} className="text-zinc-400 group-hover:translate-x-1 group-hover:text-primary transition" />
              </div>
              <p className="text-xs text-zinc-500 mt-2 leading-relaxed">Tugaskan siswa ke mitra perusahaan dan pembimbing.</p>
            </Link>
          )}

          <Link href="/dashboard/reports/attendance" className="group block rounded-lg border border-zinc-200 bg-white p-5 hover:border-primary hover:shadow-md transition duration-200 cursor-pointer">
            <div className="flex items-center justify-between">
              <span className="font-bold text-zinc-900 group-hover:text-primary transition text-sm">Rekapitulasi Absensi</span>
              <ArrowRight size={16} className="text-zinc-400 group-hover:translate-x-1 group-hover:text-primary transition" />
            </div>
            <p className="text-xs text-zinc-500 mt-2 leading-relaxed">Pantau presensi harian geofencing seluruh siswa magang.</p>
          </Link>

          <Link href="/dashboard/reports/journal" className="group block rounded-lg border border-zinc-200 bg-white p-5 hover:border-primary hover:shadow-md transition duration-200 cursor-pointer">
            <div className="flex items-center justify-between">
              <span className="font-bold text-zinc-900 group-hover:text-primary transition text-sm">Jurnal Bimbingan</span>
              <ArrowRight size={16} className="text-zinc-400 group-hover:translate-x-1 group-hover:text-primary transition" />
            </div>
            <p className="text-xs text-zinc-500 mt-2 leading-relaxed">Tinjau dan validasi laporan kegiatan harian siswa.</p>
          </Link>

          <Link href="/dashboard/rekap-nilai" className="group block rounded-lg border border-zinc-200 bg-white p-5 hover:border-primary hover:shadow-md transition duration-200 cursor-pointer">
            <div className="flex items-center justify-between">
              <span className="font-bold text-zinc-900 group-hover:text-primary transition text-sm">Rekapitulasi Nilai</span>
              <ArrowRight size={16} className="text-zinc-400 group-hover:translate-x-1 group-hover:text-primary transition" />
            </div>
            <p className="text-xs text-zinc-500 mt-2 leading-relaxed">Lihat rekapitulasi gabungan nilai sekolah & industri.</p>
          </Link>
        </div>
      </div>

      {/* Distribution by Major Table */}
      <div className="bg-white border border-zinc-200 rounded-xl p-5 shadow-xs space-y-4">
        <div className="space-y-1 border-b border-zinc-100 pb-3">
          <h3 className="text-sm font-bold text-zinc-900 uppercase tracking-wider flex items-center gap-1.5">
            <Award size={16} className="text-primary" />
            Distribusi Penempatan Siswa Magang Per Jurusan
          </h3>
          <p className="text-sm text-zinc-500">Ringkasan jumlah penempatan aktif per Program Keahlian / Jurusan.</p>
        </div>

        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-12 text-center">No</TableHead>
                <TableHead>Program Keahlian (Jurusan)</TableHead>
                <TableHead className="text-center">Jumlah Siswa Penempatan</TableHead>
                <TableHead className="w-48 text-center">Proporsi Penempatan</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {placementsByMajor.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="py-6 text-center text-zinc-400 italic text-sm">
                    Belum ada data penempatan siswa per jurusan.
                  </TableCell>
                </TableRow>
              ) : (
                placementsByMajor.map((m: any, idx: number) => {
                  const count = Number(m.count) || 0;
                  const percentage = totalPlacementsCount > 0 ? Math.round((count / totalPlacementsCount) * 100) : 0;

                  return (
                    <TableRow key={m.major_id || idx}>
                      <TableCell className="text-center font-mono text-zinc-400 font-medium">{idx + 1}</TableCell>
                      <TableCell className="font-bold text-zinc-900">{m.major_name || `Jurusan #${m.major_id}`}</TableCell>
                      <TableCell className="text-center font-bold text-zinc-800">{count} Siswa</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <div className="w-full bg-zinc-100 rounded-full h-2 overflow-hidden shadow-inner">
                            <div className="bg-primary h-2 rounded-full transition-all duration-300" style={{ width: `${percentage}%` }}></div>
                          </div>
                          <span className="text-xs font-mono font-bold text-zinc-500 w-10 text-right">{percentage}%</span>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    </div>
  );
}
