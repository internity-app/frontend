"use client";

import React, { useState, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { 
  Users, 
  ArrowRight, 
  ShieldCheck, 
  FileEdit, 
  Clock, 
  RefreshCw, 
  TrendingUp, 
  Award, 
  BookOpen, 
  CheckCircle2,
  UserCheck,
  Building2,
  Calendar
} from "lucide-react";
import { systemService } from "@/services";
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

export default function DashboardPage() {
  const { user, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();

  const [dashboardData, setDashboardData] = useState<Record<string, unknown> | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    setHeaderTitle("Dashboard Ringkasan");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  useEffect(() => {
    if (authLoading) return;

    let isMounted = true;
    const fetchDashboardData = async () => {
      try {
        setIsLoading(true);
        const res = await systemService.getDashboard();
        if (!isMounted) return;
        setDashboardData(res.data?.data || res.data || null);
      } catch (err) {
        console.error("Gagal memuat data dashboard:", err);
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
  }, [authLoading]);

  if (authLoading || isLoading) {
    return (
      <div className="flex h-[60vh] flex-col items-center justify-center space-y-3">
        <RefreshCw size={32} className="text-primary animate-spin" />
        <span className="text-sm font-semibold text-zinc-500">Memuat ringkasan dashboard...</span>
      </div>
    );
  }

  // Extract user role string nicely
  const primaryRole = user?.roles && user.roles.length > 0
    ? (typeof user.roles[0] === "string" ? user.roles[0] : ((user.roles[0] as unknown as Record<string, unknown>)?.name as string))
    : "Pengguna Dashboard";

  // Backend Dynamic Data Extraction
  const placementsByMajor = (dashboardData?.placements_by_major as Record<string, unknown>[]) || [];
  const attendanceRate = (dashboardData?.overall_attendance_rate as number) ?? null;
  const activeStudentsCount = (dashboardData?.active_students_count as number) ?? null;
  const pendingVerification = (dashboardData?.pending_verification as Record<string, number>) ?? null;

  const totalPlacementsCount = placementsByMajor.reduce((acc: number, m: Record<string, unknown>) => acc + (Number(m.count) || 0), 0);

  return (
    <div className="space-y-6 animate-in fade-in duration-200 pb-10">
      {/* Welcome Hero Card */}
      <div className="relative overflow-hidden rounded-[8px] bg-linear-to-r from-navy via-navy/95 to-primary p-6 md:p-8 text-white shadow-sm">
        <div className="relative z-10 max-w-2xl space-y-3">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-[4px] bg-white/10 border border-white/20 text-white text-xs font-semibold backdrop-blur-sm">
            <ShieldCheck size={14} className="text-primary" />
            <span>Portal Sistem Jurnal PKL</span>
          </div>
          <div className="space-y-1">
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">
              Selamat datang kembali, {user?.full_name || "Pengguna"}
            </h1>
            <p className="text-xs md:text-sm text-white/80 leading-relaxed">
              Anda masuk sebagai <span className="font-semibold text-white">{primaryRole}</span>. Pantau statistik operasional, laporan jurnal harian, dan presensi siswa PKL dalam satu tampilan terpadu.
            </p>
          </div>
        </div>
        <div className="absolute -right-16 -top-16 h-48 w-48 rounded-full bg-white/5 blur-2xl pointer-events-none"></div>
        <div className="absolute -right-32 -bottom-32 h-64 w-64 rounded-full bg-primary/20 blur-3xl pointer-events-none"></div>
      </div>

      {/* Dynamic Metric Cards */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {attendanceRate !== null && (
          <StatCard 
            title="Tingkat Kehadiran Presensi" 
            value={`${attendanceRate}%`} 
            icon={TrendingUp} 
            scopeNote="Rasio Presensi Geofence"
          />
        )}

        {activeStudentsCount !== null && (
          <StatCard 
            title="Siswa PKL Aktif" 
            value={`${activeStudentsCount} Siswa`} 
            icon={Users} 
            scopeNote="Total Siswa Bimbingan"
          />
        )}

        {pendingVerification !== null && (
          <>
            <StatCard 
              title="Jurnal Menunggu Validasi" 
              value={`${pendingVerification.journals || 0} Jurnal`} 
              icon={FileEdit} 
              scopeNote="Verifikasi Pending"
            />
            <StatCard 
              title="Absensi Menunggu Validasi" 
              value={`${pendingVerification.attendances || 0} Absensi`} 
              icon={CheckCircle2} 
              scopeNote="Geofence & Jam Kerja"
            />
          </>
        )}

        {totalPlacementsCount > 0 && (
          <StatCard 
            title="Total Penempatan Magang" 
            value={`${totalPlacementsCount} Penempatan`} 
            icon={UserCheck} 
            scopeNote="Seluruh Mitra Industri"
          />
        )}

        {placementsByMajor.length > 0 && (
          <StatCard 
            title="Program Keahlian (Jurusan)" 
            value={`${placementsByMajor.length} Jurusan`} 
            icon={BookOpen} 
            scopeNote="Jurusan Magang Aktif"
          />
        )}
      </div>

      {/* Quick Actions & Navigation */}
      <div className="space-y-3 pt-2">
        <h2 className="text-base md:text-lg font-bold text-navy tracking-tight">Aksi Cepat & Navigasi Operasional</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Link href="/dashboard/placements" className="group block rounded-[8px] border border-border bg-white p-5 hover:border-primary hover:shadow-md transition duration-200 cursor-pointer">
            <div className="flex items-center justify-between">
              <span className="font-bold text-navy group-hover:text-primary transition text-sm">Penempatan Siswa</span>
              <ArrowRight size={16} className="text-text-muted group-hover:translate-x-1 group-hover:text-primary transition" />
            </div>
            <p className="text-xs text-text-muted mt-2 leading-relaxed">Kelola ploting siswa ke mitra perusahaan dan pembimbing.</p>
          </Link>

          <Link href="/dashboard/reports/attendance" className="group block rounded-[8px] border border-border bg-white p-5 hover:border-primary hover:shadow-md transition duration-200 cursor-pointer">
            <div className="flex items-center justify-between">
              <span className="font-bold text-navy group-hover:text-primary transition text-sm">Rekap Presensi</span>
              <ArrowRight size={16} className="text-text-muted group-hover:translate-x-1 group-hover:text-primary transition" />
            </div>
            <p className="text-xs text-text-muted mt-2 leading-relaxed">Pantau presensi harian geofencing seluruh siswa magang.</p>
          </Link>

          <Link href="/dashboard/reports/journal" className="group block rounded-[8px] border border-border bg-white p-5 hover:border-primary hover:shadow-md transition duration-200 cursor-pointer">
            <div className="flex items-center justify-between">
              <span className="font-bold text-navy group-hover:text-primary transition text-sm">Rekap Jurnal Harian</span>
              <ArrowRight size={16} className="text-text-muted group-hover:translate-x-1 group-hover:text-primary transition" />
            </div>
            <p className="text-xs text-text-muted mt-2 leading-relaxed">Tinjau dan validasi laporan kegiatan harian siswa PKL.</p>
          </Link>

          <Link href="/dashboard/grade-summary" className="group block rounded-[8px] border border-border bg-white p-5 hover:border-primary hover:shadow-md transition duration-200 cursor-pointer">
            <div className="flex items-center justify-between">
              <span className="font-bold text-navy group-hover:text-primary transition text-sm">Rekapitulasi Nilai</span>
              <ArrowRight size={16} className="text-text-muted group-hover:translate-x-1 group-hover:text-primary transition" />
            </div>
            <p className="text-xs text-text-muted mt-2 leading-relaxed">Lihat rekapitulasi gabungan nilai sekolah & industri.</p>
          </Link>
        </div>
      </div>

      {/* Distribution by Major Table (If Present) */}
      {placementsByMajor.length > 0 && (
        <div className="bg-white border border-border rounded-[8px] p-5 shadow-sm space-y-4">
          <div className="space-y-1 border-b border-border pb-3">
            <h3 className="text-xs font-bold text-navy uppercase tracking-[0.03em] flex items-center gap-1.5">
              <Award size={16} className="text-primary" />
              Distribusi Penempatan Siswa Magang Per Jurusan
            </h3>
            <p className="text-xs text-text-muted">Ringkasan jumlah penempatan aktif per Program Keahlian / Jurusan.</p>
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
                {placementsByMajor.map((m: Record<string, unknown>, idx: number) => {
                  const count = Number(m.count) || 0;
                  const percentage = totalPlacementsCount > 0 ? Math.round((count / totalPlacementsCount) * 100) : 0;

                  return (
                    <TableRow key={(m.major_id as number) || idx}>
                      <TableCell className="text-center font-mono text-text-muted font-medium">{idx + 1}</TableCell>
                      <TableCell className="font-bold text-navy">{(m.major_name as string) || `Jurusan #${m.major_id as number}`}</TableCell>
                      <TableCell className="text-center font-mono font-bold text-navy">{count} Siswa</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <div className="w-full bg-bg rounded-full h-2 overflow-hidden shadow-inner">
                            <div className="bg-primary h-2 rounded-full transition-all duration-300" style={{ width: `${percentage}%` }}></div>
                          </div>
                          <span className="text-xs font-mono font-bold text-text-muted w-10 text-right">{percentage}%</span>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </div>
      )}
    </div>
  );
}
