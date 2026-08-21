"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { useAuthStore } from "@/stores/useAuthStore";
import { ShieldCheck, RefreshCw, Users, FileEdit, TrendingUp, Award, BookOpen, CheckCircle2, UserCheck, CalendarCheck, Clock, Building2, Camera, ClipboardList as IconClipboardList, PenTool } from "lucide-react";

import StatCard from "@/components/ui/StatCard";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";

import { useDashboardQuery } from "@/hooks/queries/useDashboardQueries";
import { SchoolDashboardData, CompanyDashboardData, StudentDashboardData } from "@/types/system";
import { useTodayAttendanceQuery } from "@/hooks/queries/useAttendanceQueries";
import Badge from "@/components/ui/Badge";

export default function DashboardPage() {
  const { user, isLoading: authLoading } = useAuthStore();
  const { data: dashboardData, isLoading: isDashboardLoading } = useDashboardQuery(!authLoading);

  if (authLoading || isDashboardLoading) {
    return (
      <div className="flex h-[60vh] flex-col items-center justify-center space-y-3 animate-in fade-in">
        <RefreshCw size={32} className="text-primary animate-spin" />
        <span className="text-sm font-semibold text-text-muted">Memuat ringkasan dashboard...</span>
      </div>
    );
  }

  const primaryRole = user?.roles && user.roles.length > 0
    ? user.roles[0]
    : "Pengguna Dashboard";

  return (
    <div className="space-y-6 animate-in fade-in duration-200 pb-10">
      <div className="relative overflow-hidden rounded-lg bg-linear-to-r from-navy via-navy/95 to-primary p-6 md:p-8 text-white shadow-sm">
        <div className="relative z-5 max-w-2xl space-y-3">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded bg-white/10 border border-white/20 text-white text-xs font-semibold backdrop-blur-sm">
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

      {dashboardData && (
        <>
          <SchoolAnalyticsPanel data={dashboardData as SchoolDashboardData} />
          <CompanyAnalyticsPanel data={dashboardData as CompanyDashboardData} />
          <StudentAnalyticsPanel data={dashboardData as StudentDashboardData} />
        </>
      )}
    </div>
  );
}

function SchoolAnalyticsPanel({ data }: { data: SchoolDashboardData | null }) {
  const placementsByMajor = useMemo(() => data?.placements_by_major || [], [data]);
  const totalPlacementsCount = useMemo(() => 
    placementsByMajor.reduce((acc, m) => acc + (m.placement_count || m.count || 0), 0),
  [placementsByMajor]);

  if (!data || (data.role !== "school" && data.role !== "admin" && data.role !== "system")) return null;

  const hasSupervision = data.supervision && data.supervision.assigned_placements !== undefined;

  return (
    <div className="space-y-6">
      <div className={`grid grid-cols-1 gap-5 sm:grid-cols-2 ${hasSupervision ? 'lg:grid-cols-4' : 'lg:grid-cols-3'}`}>
        <StatCard 
          title="Tingkat Kehadiran Presensi" 
          value={`${data.overall_attendance_rate}%`} 
          icon={TrendingUp} 
          scopeNote="Rasio Kehadiran Sekolah"
        />
        <StatCard 
          title="Total Penempatan Magang" 
          value={`${totalPlacementsCount} Penempatan`} 
          icon={UserCheck} 
          scopeNote="Seluruh Mitra Industri"
        />
        <StatCard 
          title="Program Keahlian (Jurusan)" 
          value={`${placementsByMajor.length} Jurusan`} 
          icon={BookOpen} 
          scopeNote="Jurusan Magang Aktif"
        />
        {data.supervision && data.supervision.assigned_placements !== undefined && (
          <StatCard 
            title="Siswa Bimbingan" 
            value={`${data.supervision.assigned_placements} Siswa`} 
            icon={Users} 
            scopeNote="Penempatan yang Anda Bimbing"
          />
        )}
      </div>

      {placementsByMajor.length > 0 && (
        <div className="bg-white border border-border rounded-lg p-5 shadow-sm space-y-4">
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
                {placementsByMajor.map((m, idx) => {
                  const count = m.placement_count || m.count || 0;
                  const percentage = totalPlacementsCount > 0 ? Math.round((count / totalPlacementsCount) * 100) : 0;

                  return (
                    <TableRow key={m.major_id || idx}>
                      <TableCell className="text-center font-mono text-text-muted font-medium">{idx + 1}</TableCell>
                      <TableCell className="font-bold text-navy">{m.major_name || `Jurusan #${m.major_id || idx}`}</TableCell>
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

function CompanyAnalyticsPanel({ data }: { data: CompanyDashboardData | null }) {
  if (!data || data.role !== "company") return null;

  const pendingVerification = data.pending_verification || { journals: 0, attendances: 0, leaves: 0 };

  return (
    <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Link href="/dashboard/student/attendance" className="bg-primary hover:bg-primary-hover text-white rounded-lg p-4 flex flex-col items-center justify-center gap-2 transition-colors shadow-sm">
            <Camera size={24} />
            <span className="font-semibold text-sm">Absen Hari Ini</span>
          </Link>
          <Link href="/dashboard/student/attendance/history" className="bg-white border border-border hover:bg-bg rounded-lg p-4 flex flex-col items-center justify-center gap-2 transition-colors shadow-sm text-navy">
            <IconClipboardList size={24} className="text-primary" />
            <span className="font-semibold text-sm">Riwayat Absen</span>
          </Link>
          <Link href="/dashboard/student/journal/create" className="bg-white border border-border hover:bg-bg rounded-lg p-4 flex flex-col items-center justify-center gap-2 transition-colors shadow-sm text-navy">
            <PenTool size={24} className="text-primary" />
            <span className="font-semibold text-sm">Tulis Jurnal Sekarang</span>
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard 
          title="Siswa PKL Aktif" 
          value={`${data.active_students_count || 0} Siswa`} 
          icon={Users} 
          scopeNote="Total Siswa Bimbingan"
        />
        <StatCard 
          title="Jurnal Menunggu Validasi" 
          value={`${pendingVerification.journals} Jurnal`} 
          icon={FileEdit} 
          scopeNote="Verifikasi Pending"
        />
        <StatCard 
          title="Absensi Menunggu Validasi" 
          value={`${pendingVerification.attendances} Absensi`} 
          icon={CheckCircle2} 
          scopeNote="Geofence & Jam Kerja"
        />
        <StatCard 
          title="Izin / Cuti Menunggu" 
          value={`${pendingVerification.leaves} Pengajuan`} 
          icon={TrendingUp} 
          scopeNote="Verifikasi Cuti Pending"
        />
      </div>
    </div>
  );
}
function StudentAnalyticsPanel({ data }: { data: StudentDashboardData | null }) {
  const { data: todayData, isLoading: isLoadingToday } = useTodayAttendanceQuery();

  if (!data || (data.role !== 'student' && data.role !== 'guardian')) return null;

  const att = data.attendance_summary || { present: 0, late: 0, sick: 0, permission: 0, alfa: 0 };
  const jour = data.journal_summary || { total_submitted: 0, approved: 0, pending: 0, rejected: 0 };
  const hasPlacement = !!data.placement;

  const isCheckedIn = !!todayData?.attendance?.check_in_at;
  const isCheckedOut = !!todayData?.attendance?.check_out_at;
  const isHoliday = todayData?.attendance?.attendance_status === "Holiday";
  const isOnLeave = ["Leave"].includes(todayData?.attendance?.attendance_status || "");

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {hasPlacement && (
          <div className="bg-white border border-border rounded-lg p-5 shadow-sm space-y-4">
            <div className="space-y-1 border-b border-border pb-3">
              <h3 className="text-sm font-bold text-navy flex items-center gap-1.5">
                <Building2 size={18} className="text-primary" />
                Informasi Penempatan Magang
              </h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <p className="text-xs text-text-muted mb-1 uppercase font-semibold">Perusahaan / Industri</p>
                <p className="font-semibold text-navy">{data.placement?.company_name}</p>
              </div>
              <div>
                <p className="text-xs text-text-muted mb-1 uppercase font-semibold">Lokasi Cabang</p>
                <p className="font-semibold text-navy">{data.placement?.branch_name}</p>
              </div>
              <div>
                <p className="text-xs text-text-muted mb-1 uppercase font-semibold">Tanggal Mulai</p>
                <p className="font-semibold text-navy">{data.placement?.start_date}</p>
              </div>
              <div>
                <p className="text-xs text-text-muted mb-1 uppercase font-semibold">Tanggal Berakhir</p>
                <p className="font-semibold text-navy">{data.placement?.end_date}</p>
              </div>
            </div>
          </div>
        )}

        {hasPlacement && data.role === "student" && (
          <div className="bg-white border border-border rounded-lg p-5 shadow-sm space-y-4 flex flex-col">
            <h3 className="text-sm font-bold text-navy flex items-center gap-1.5 border-b border-border pb-3">
              <CalendarCheck size={18} className="text-primary" />
              Status Hari Ini
            </h3>
            {isLoadingToday ? (
              <div className="flex-1 flex justify-center items-center"><RefreshCw className="animate-spin text-text-muted" /></div>
            ) : (
              <div className="space-y-3 text-sm flex-1">
                <div className="flex justify-between border-b border-border pb-2">
                  <span className="text-text-muted">Tipe Penempatan</span>
                  <span className="font-medium text-navy">{todayData?.placement_type || "-"}</span>
                </div>
                <div className="flex justify-between border-b border-border pb-2">
                  <span className="text-text-muted">Jam Masuk</span>
                  <span className="font-medium text-navy">{todayData?.work_schedule?.check_in_start || "-"}</span>
                </div>
                <div className="flex justify-between border-b border-border pb-2">
                  <span className="text-text-muted">Jam Pulang</span>
                  <span className="font-medium text-navy">{todayData?.work_schedule?.check_out_start || "-"}</span>
                </div>
                <div className="flex justify-between pt-2">
                  <span className="text-text-muted">Status Anda</span>
                  {isCheckedOut ? (
                    <Badge variant="success">Selesai</Badge>
                  ) : isCheckedIn ? (
                    <Badge variant="warning">Sedang Bekerja</Badge>
                  ) : isHoliday ? (
                    <Badge variant="neutral">Libur</Badge>
                  ) : isOnLeave ? (
                    <Badge variant="warning">Izin / Sakit</Badge>
                  ) : (
                    <Badge variant="danger">Belum Absen</Badge>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Link href="/dashboard/student/attendance" className="bg-primary hover:bg-primary-hover text-white rounded-lg p-4 flex flex-col items-center justify-center gap-2 transition-colors shadow-sm">
            <Camera size={24} />
            <span className="font-semibold text-sm">Absen Hari Ini</span>
          </Link>
          <Link href="/dashboard/student/attendance/history" className="bg-white border border-border hover:bg-bg rounded-lg p-4 flex flex-col items-center justify-center gap-2 transition-colors shadow-sm text-navy">
            <IconClipboardList size={24} className="text-primary" />
            <span className="font-semibold text-sm">Riwayat Absen</span>
          </Link>
          <Link href="/dashboard/student/journal/create" className="bg-white border border-border hover:bg-bg rounded-lg p-4 flex flex-col items-center justify-center gap-2 transition-colors shadow-sm text-navy">
            <PenTool size={24} className="text-primary" />
            <span className="font-semibold text-sm">Tulis Jurnal Sekarang</span>
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard 
          title="Kehadiran Tepat Waktu" 
          value={`${att.present} Hari`} 
          icon={CheckCircle2} 
          scopeNote="Total Hadir (On Time)"
        />
        <StatCard 
          title="Keterlambatan" 
          value={`${att.late} Hari`} 
          icon={Clock} 
          scopeNote="Total Terlambat"
        />
        <StatCard 
          title="Izin & Sakit" 
          value={`${att.sick + att.permission} Hari`} 
          icon={CalendarCheck} 
          scopeNote="Sakit / Izin Resmi"
        />
        <StatCard 
          title="Jurnal Disetujui" 
          value={`${jour.approved} Jurnal`} 
          icon={FileEdit} 
          scopeNote={`Dari total ${jour.total_submitted} jurnal`}
        />
      </div>
    </div>
  );
}



