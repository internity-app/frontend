"use client";

import React, { useState, useEffect } from "react";
import { api } from "@/lib/api";
import { 
  Users, 
  ArrowRight, 
  ShieldCheck, 
  FileEdit, 
  Building2,
  Clock,
  RefreshCw,
  CheckCircle2
} from "lucide-react";
import StatCard from "@/components/ui/StatCard";
import MissingRelationAlert from "@/components/ui/MissingRelationAlert";
import Link from "next/link";

interface CompanyDashboardViewProps {
  user: Record<string, any> | null;
  hasRole: (role: string) => boolean;
  authLoading: boolean;
}

export default function CompanyDashboardView({ user, hasRole, authLoading }: CompanyDashboardViewProps) {
  const companyId = (user?.profile?.company_id as number) || (user as any)?.company_id || 0;
  const isCompanyUser = hasRole("Admin Perusahaan") || hasRole("Pembimbing Perusahaan");

  const [dashboardStats, setDashboardStats] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (authLoading) return;

    let isMounted = true;
    const fetchCompanyDashboardData = async () => {
      try {
        setIsLoading(true);
        const dashRes = await api.get("/v1/dashboard");
        if (!isMounted) return;
        setDashboardStats(dashRes.data?.data || dashRes.data || null);
      } catch (err) {
        console.error("Gagal memuat data dashboard industri:", err);
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    fetchCompanyDashboardData();

    return () => {
      isMounted = false;
    };
  }, [authLoading, user]);

  if (authLoading || isLoading) {
    return (
      <div className="flex h-[50vh] flex-col items-center justify-center space-y-3">
        <RefreshCw size={32} className="text-primary animate-spin" />
        <span className="text-sm font-bold text-zinc-500">Memuat data dasbor perusahaan...</span>
      </div>
    );
  }

  const primaryRole = user?.roles && user.roles.length > 0
    ? (typeof user.roles[0] === "string" ? user.roles[0] : (user.roles[0] as any).name)
    : "Peran Industri";

  if (isCompanyUser && (!companyId || companyId === 0)) {
    return (
      <div className="space-y-6 animate-in fade-in duration-200">
        <div className="relative overflow-hidden rounded-xl bg-linear-to-r from-primary to-zinc-900 p-6 md:p-8 text-white shadow-md">
          <div className="relative z-10 max-w-2xl space-y-4">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-secondary/20 border border-secondary/30 text-secondary text-[10px] font-bold uppercase tracking-wider">
              <ShieldCheck size={12} />
              <span>Sektor DUDI Mitra</span>
            </div>
            <div className="space-y-1">
              <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">
                Selamat datang kembali, {user?.full_name || "Administrator"}
              </h1>
              <p className="text-xs md:text-sm text-zinc-300 leading-relaxed">
                Anda terdaftar sebagai <span className="font-semibold text-white">{primaryRole}</span>.
              </p>
            </div>
          </div>
          <div className="absolute -right-16 -top-16 h-48 w-48 rounded-full bg-secondary/10 blur-xl pointer-events-none"></div>
          <div className="absolute -right-32 -bottom-32 h-64 w-64 rounded-full bg-primary/20 blur-2xl pointer-events-none"></div>
        </div>

        <MissingRelationAlert type="company" />
      </div>
    );
  }

  const activeStudentsCount = dashboardStats?.active_students_count ?? 0;
  const pendingJournalsCount = dashboardStats?.pending_verification?.journals ?? 0;
  const pendingAttendancesCount = dashboardStats?.pending_verification?.attendances ?? 0;
  const pendingLeavesCount = dashboardStats?.pending_verification?.leaves ?? 0;

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Welcome Banner Card */}
      <div className="relative overflow-hidden rounded-xl bg-linear-to-r from-primary to-zinc-900 p-6 md:p-8 text-white shadow-md">
        <div className="relative z-10 max-w-2xl space-y-4">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-secondary/20 border border-secondary/30 text-secondary text-[10px] font-bold uppercase tracking-wider">
            <ShieldCheck size={12} />
            <span>Sektor DUDI Mitra PKL</span>
          </div>
          <div className="space-y-1">
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">
              Selamat datang kembali, {user?.full_name || "Pembimbing Industri"}
            </h1>
            <p className="text-xs md:text-sm text-zinc-300 leading-relaxed">
              Anda masuk sebagai <span className="font-semibold text-white">{primaryRole}</span>. Pantau dan verifikasi presensi geofence harian, permohonan izin, serta jurnal aktivitas siswa PKL instansi Anda.
            </p>
          </div>
        </div>
        <div className="absolute -right-16 -top-16 h-48 w-48 rounded-full bg-secondary/10 blur-xl pointer-events-none"></div>
        <div className="absolute -right-32 -bottom-32 h-64 w-64 rounded-full bg-primary/20 blur-2xl pointer-events-none"></div>
      </div>

      {/* Metric Cards Overview from GET /v1/dashboard */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard 
          title="Siswa Magang Aktif" 
          value={`${activeStudentsCount} Siswa`} 
          icon={Users} 
          scopeNote="Total Bimbingan Industri"
        />
        <StatCard 
          title="Jurnal Menunggu Verifikasi" 
          value={`${pendingJournalsCount} Jurnal`} 
          icon={FileEdit} 
          scopeNote="Verifikasi Industri"
        />
        <StatCard 
          title="Absensi Menunggu Verifikasi" 
          value={`${pendingAttendancesCount} Absensi`} 
          icon={CheckCircle2} 
          scopeNote="Geofence & Jam Kerja"
        />
        <StatCard 
          title="Permohonan Izin Menunggu" 
          value={`${pendingLeavesCount} Permohonan`} 
          icon={Clock} 
          scopeNote="Persetujuan Perusahaan"
        />
      </div>

      {/* Quick Actions Links */}
      <div className="space-y-3 pt-2">
        <h2 className="text-base md:text-lg font-bold text-zinc-900 tracking-tight">Aksi Cepat Verifikasi & Operasional Industri</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Link href="/dashboard/company/validate-attendance" className="group block rounded-lg border border-zinc-200 bg-white p-5 hover:border-primary hover:shadow-md transition duration-200 cursor-pointer">
            <div className="flex items-center justify-between">
              <span className="font-bold text-zinc-900 group-hover:text-primary transition text-sm">Verifikasi Absensi Harian</span>
              <ArrowRight size={16} className="text-zinc-400 group-hover:translate-x-1 group-hover:text-primary transition" />
            </div>
            <p className="text-xs text-zinc-500 mt-2 leading-relaxed">Verifikasi kehadiran dan toleransi terlambat siswa di lokasi kantor cabang.</p>
          </Link>

          <Link href="/dashboard/company/validate-weekly" className="group block rounded-lg border border-zinc-200 bg-white p-5 hover:border-primary hover:shadow-md transition duration-200 cursor-pointer">
            <div className="flex items-center justify-between">
              <span className="font-bold text-zinc-900 group-hover:text-primary transition text-sm">Verifikasi Jurnal Harian</span>
              <ArrowRight size={16} className="text-zinc-400 group-hover:translate-x-1 group-hover:text-primary transition" />
            </div>
            <p className="text-xs text-zinc-500 mt-2 leading-relaxed">Tinjau, beri umpan balik, dan setujui laporan jurnal kegiatan siswa.</p>
          </Link>

          <Link href="/dashboard/company/assessments" className="group block rounded-lg border border-zinc-200 bg-white p-5 hover:border-primary hover:shadow-md transition duration-200 cursor-pointer">
            <div className="flex items-center justify-between">
              <span className="font-bold text-zinc-900 group-hover:text-primary transition text-sm">Input Penilaian Industri</span>
              <ArrowRight size={16} className="text-zinc-400 group-hover:translate-x-1 group-hover:text-primary transition" />
            </div>
            <p className="text-xs text-zinc-500 mt-2 leading-relaxed">Isi nilai evaluasi kinerja dan hard/soft skill siswa selama magang.</p>
          </Link>
        </div>
      </div>
    </div>
  );
}
