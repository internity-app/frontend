"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useAuthStore } from "@/stores/useAuthStore";
import { ROLE_IDS } from "@/constants/roles";
import { RefreshCw, Users, FileEdit, TrendingUp, Award, BookOpen, CheckCircle2, UserCheck, CalendarCheck, Clock, Building2, Camera, ClipboardList as IconClipboardList, PenTool } from "lucide-react";

import StatCard from "@/components/ui/StatCard";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/Table";

import { useDashboardQuery } from "@/hooks/queries/global/dashboardQueries";
import { SchoolDashboardData, CompanyDashboardData, StudentDashboardData, GuardianDashboardData } from "@/types";
import { useTodayAttendanceQuery } from "@/hooks/queries/student/attendancesQueries";
import GuardianHeroStatusCard from "./guardian/_components/GuardianHeroStatusCard";
import GuardianStudentSelectorPills from "./guardian/_components/GuardianStudentSelectorPills";
import Badge from "@/components/ui/Badge";
import { useAcademicYearsQuery } from '@/hooks/queries/school/academicYearsQueries';
import { useInternshipPeriodsQuery } from '@/hooks/queries/school/internshipPeriodsQueries';
import Select from "@/components/ui/Select";
import { Cell, BarChart, Bar, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer, LineChart, Line, CartesianGrid } from 'recharts';
import NotificationPermissionPrompt from "@/components/notifications/NotificationPermissionPrompt";

export default function DashboardPage() {
  const { user, isLoading: authLoading, hasRoleType, hasRole, hasPermission } = useAuthStore();
  const isStudent = Boolean(hasRoleType("student") || hasRole(ROLE_IDS.SISWA));
  const isGuardian = Boolean(hasRoleType("guardian") || hasRole(ROLE_IDS.ORANG_TUA));
  const canFilterPeriod = !authLoading && !isStudent && !isGuardian;

  const [selectedYearId, setSelectedYearId] = useState<string>("");
  const [selectedPeriodId, setSelectedPeriodId] = useState<string>("");

  const { data: yearsData, isLoading: isLoadingYears } = useAcademicYearsQuery(
    { per_page: 50 },
    canFilterPeriod
  );

  const years = useMemo(() => yearsData?.data || [], [yearsData?.data]);

  const activeYearId = useMemo(() => {
    if (years.length === 0) return "";
    const active = years.find((y) => y.is_active);
    return active ? String(active.id) : String(years[0].id);
  }, [years]);

  const effectiveYearId = selectedYearId || activeYearId;

  const { data: periodsData, isLoading: isLoadingPeriods } = useInternshipPeriodsQuery(
    {
      academic_year_id: effectiveYearId || undefined,
      per_page: 50,
    },
    canFilterPeriod && Boolean(effectiveYearId)
  );

  const periods = useMemo(() => periodsData?.data || [], [periodsData?.data]);

  const activePeriodId = useMemo(() => {
    if (periods.length === 0) return "";
    const active = periods.find((p) => p.is_active);
    return active ? String(active.id) : String(periods[0].id);
  }, [periods]);

  const effectivePeriodId = selectedPeriodId || activePeriodId;

  const handleYearChange = (newYearId: string) => {
    setSelectedYearId(newYearId);
    setSelectedPeriodId("");
  };

  const yearOptions = useMemo(() => {
    return [
      { value: "", label: "Pilih Tahun Ajaran" },
      ...years.map((y) => ({ value: String(y.id), label: y.name })),
    ];
  }, [years]);

  const periodOptions = useMemo(() => {
    return [
      { value: "", label: "Pilih Periode" },
      ...periods.map((p) => ({ value: String(p.id), label: p.name })),
    ];
  }, [periods]);

  const isPeriodFilterReady = !canFilterPeriod || (!isLoadingYears && !isLoadingPeriods);
  const isDashboardEnabled = !authLoading && isPeriodFilterReady;

  const { data: dashboardData, isLoading: isDashboardLoading } = useDashboardQuery(
    isDashboardEnabled,
    effectivePeriodId || undefined
  );

  const shouldFilterByPeriod =
    dashboardData &&
    (dashboardData.role === "school" || dashboardData.role === "admin" || dashboardData.role === "company");

  if (authLoading || (canFilterPeriod && !isPeriodFilterReady) || isDashboardLoading) {
    return (
      <div className="flex h-[60vh] flex-col items-center justify-center space-y-3 animate-in fade-in">
        <RefreshCw size={32} className="text-primary animate-spin" />
        <span className="text-sm font-semibold text-text-muted">Memuat ringkasan dashboard...</span>
      </div>
    );
  }

  const primaryRoleRaw = user?.roles?.[0];
  const primaryRole = typeof primaryRoleRaw === "string" 
    ? primaryRoleRaw 
    : (primaryRoleRaw?.name || "Pengguna Dashboard");

  const canReadSchoolAnalytics = hasPermission("school-analytics:read");
  const canReadCompanyAnalytics = hasPermission("company-analytics:read");
  const canReadStudentAnalytics = hasPermission("student-analytics:read");

  return (
    <>
      <NotificationPermissionPrompt />

      <div className="space-y-6 animate-in fade-in duration-200 pb-10">
        <div className="rounded-sm border border-border border-l-4 border-l-primary bg-linear-to-r from-primary/4 via-white to-white p-5 sm:p-6 shadow-xs flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-navy">
                Selamat datang kembali, {user?.full_name || "Pengguna"}
              </h1>
              <span className="inline-flex items-center rounded-sm bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary border border-primary/20">
                {primaryRole}
              </span>
            </div>
            <p className="text-sm text-text-muted leading-relaxed max-w-2xl">
              Pantau ringkasan aktivitas operasional, laporan jurnal harian, dan presensi siswa PKL secara terpadu.
            </p>
          </div>

          {shouldFilterByPeriod && (
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-4 lg:pt-0 border-t lg:border-t-0 border-border shrink-0">
              <div className="w-full sm:w-48">
                <Select
                  value={effectiveYearId}
                  onChange={(e) => handleYearChange(e.target.value)}
                  options={yearOptions}
                  disabled={isLoadingYears}
                />
              </div>
              <div className="w-full sm:w-48">
                <Select
                  value={effectivePeriodId}
                  onChange={(e) => setSelectedPeriodId(e.target.value)}
                  options={periodOptions}
                  disabled={isLoadingPeriods || !effectiveYearId || periods.length === 0}
                />
              </div>
            </div>
          )}
        </div>

        {dashboardData && (
          <>
            {canReadSchoolAnalytics && (
              <SchoolAnalyticsPanel data={dashboardData as SchoolDashboardData} />
            )}
            {canReadCompanyAnalytics && (
              <CompanyAnalyticsPanel data={dashboardData as CompanyDashboardData} primaryRole={primaryRole} />
            )}
            {canReadStudentAnalytics && (
              <StudentAnalyticsPanel data={dashboardData as StudentDashboardData} />
            )}
          </>
        )}
        
        {!dashboardData && (
          <div className="p-4 bg-red-100 text-red-700 rounded-md">
            Dashboard Data is empty or null.
          </div>
        )}
      </div>
    </>
  );
}

const COLORS = ['#14b8a6', '#0ea5e9', '#8b5cf6', '#f59e0b', '#ec4899', '#10b981', '#6366f1'];

const formatIndonesianDay = (day: string): string => {
  if (!day) return "";
  const dayMap: Record<string, string> = {
    Mon: "Senin",
    Tue: "Selasa",
    Wed: "Rabu",
    Thu: "Kamis",
    Fri: "Jumat",
    Sat: "Sabtu",
    Sun: "Minggu",
    Sen: "Senin",
    Sel: "Selasa",
    Rab: "Rabu",
    Kam: "Kamis",
    Jum: "Jumat",
    Sab: "Sabtu",
    Min: "Minggu",
    Monday: "Senin",
    Tuesday: "Selasa",
    Wednesday: "Rabu",
    Thursday: "Kamis",
    Friday: "Jumat",
    Saturday: "Sabtu",
    Sunday: "Minggu",
  };
  return dayMap[day] || day;
};

function SchoolAnalyticsPanel({ data }: { data: SchoolDashboardData | null }) {
  const placementsByMajor = useMemo(() => data?.placements_by_major || [], [data?.placements_by_major]);
  const totalPlacementsCount = useMemo(() => 
    placementsByMajor.reduce((acc, m) => acc + (m.placement_count || m.count || 0), 0),
  [placementsByMajor]);

  const trend = useMemo(() => {
    const rawTrend = data?.attendance_trend || [];
    return rawTrend.map((item) => ({
      ...item,
      day: formatIndonesianDay(item.day),
    }));
  }, [data?.attendance_trend]);

  if (!data || (data.role !== "school" && data.role !== "admin" && data.role !== "system")) return null;

  const hasSupervision = data.supervision && data.supervision.assigned_placements !== undefined;
  const activities = data.recent_activities || [];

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

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 space-y-6">
          {placementsByMajor.length > 0 && (
            <div className="bg-white border border-border rounded-lg p-5 shadow-sm space-y-4">
              <div className="space-y-1 border-b border-border pb-3">
                <h3 className="text-xs font-bold text-navy uppercase tracking-[0.03em] flex items-center gap-1.5">
                  <Award size={16} className="text-primary" />
                  Distribusi Penempatan Siswa Magang Per Jurusan
                </h3>
              </div>
              <div className="h-72 w-full mt-4">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={placementsByMajor} margin={{ top: 5, right: 5, bottom: 20, left: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                    <XAxis dataKey="major_name" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#64748B' }} interval={0} angle={-25} textAnchor="end" />
                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748B' }} />
                    <Tooltip cursor={{ fill: '#F1F5F9' }} contentStyle={{ borderRadius: '4px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                    <Bar dataKey="placement_count" name="Siswa" radius={[4, 4, 0, 0]}>
                      {placementsByMajor.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {trend.length > 0 && (
            <div className="bg-white border border-border rounded-lg p-5 shadow-sm space-y-4">
              <div className="space-y-1 border-b border-border pb-3">
                <h3 className="text-xs font-bold text-navy uppercase tracking-[0.03em] flex items-center gap-1.5">
                  <TrendingUp size={16} className="text-primary" />
                  Tren Kehadiran (7 Hari Terakhir)
                </h3>
              </div>
              <div className="h-64 w-full mt-4">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={trend} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                    <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748B' }} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748B' }} />
                    <Tooltip 
                      contentStyle={{ borderRadius: '4px', border: '1px solid #E2E8F0', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} 
                      formatter={(value: unknown) => `${(value as number) || 0} Siswa`}
                    />
                    <Legend iconType="circle" wrapperStyle={{ fontSize: '12px' }} />
                    <Line type="monotone" name="Hadir" dataKey="present" stroke="#10B981" strokeWidth={3} dot={{ r: 4 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </div>
        
        <div className="xl:col-span-1 bg-white border border-border rounded-lg p-5 shadow-sm space-y-4 flex flex-col">
          <div className="space-y-1 border-b border-border pb-3">
            <h3 className="text-xs font-bold text-navy uppercase tracking-[0.03em] flex items-center gap-1.5">
              <Clock size={16} className="text-primary" />
              Aktivitas Terbaru
            </h3>
          </div>
          <div className="flex-1 overflow-x-auto">
            <Table className="min-w-62.5">
              <TableHeader className="w-auto">
                <TableRow className="bg-bg/50">
                  <TableHead className="w-auto">Nama Siswa</TableHead>
                  <TableHead className="w-auto">Aktivitas</TableHead>
                  <TableHead className="w-auto">Waktu</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {activities.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={3} className="text-center text-text-muted">Belum ada aktivitas terbaru</TableCell>
                  </TableRow>
                ) : (
                  activities.map((act, i) => (
                    <TableRow key={i}>
                      <TableCell className="font-semibold">{act.user}</TableCell>
                      <TableCell className="text-text">{act.action}</TableCell>
                      <TableCell className="text-xs text-text-muted">{act.time}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </div>

      </div>
    </div>
  );
}
function CompanyAnalyticsPanel({ data, primaryRole }: { data: CompanyDashboardData | null, primaryRole?: string }) {
  const trend = useMemo(() => {
    const rawTrend = data?.attendance_trend || [];
    return rawTrend.map((item) => ({
      ...item,
      day: formatIndonesianDay(item.day),
    }));
  }, [data?.attendance_trend]);

  if (!data || data.role !== "company") return null;

  const pendingVerification = data.pending_verification || { journals: 0, attendances: 0, leaves: 0 };
  const activeStudentsTitle = primaryRole === "Admin Perusahaan" 
    ? "Total Siswa PKL di Perusahaan" 
    : "Total Siswa Bimbingan";

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard 
          title={activeStudentsTitle} 
          value={`${data.active_students_count || 0} Siswa`} 
          icon={Users} 
          scopeNote="Aktif saat ini"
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
      
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {trend.length > 0 && (
          <div className="xl:col-span-2 bg-white border border-border rounded-lg p-5 shadow-sm space-y-4">
            <div className="space-y-1 border-b border-border pb-3">
              <h3 className="text-sm font-bold text-navy flex items-center gap-1.5">
                <TrendingUp size={18} className="text-primary" />
                Tren Absensi Siswa (7 Hari Terakhir)
              </h3>
            </div>
            <div className="h-72 w-full mt-4">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trend} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                  <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748B' }} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748B' }} />
                  <Tooltip 
                    contentStyle={{ borderRadius: '4px', border: '1px solid #E2E8F0', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                    formatter={(value: unknown) => `${(value as number) || 0} Siswa`}
                  />
                  <Legend iconType="circle" wrapperStyle={{ fontSize: '12px' }} />
                  <Line type="monotone" name="Hadir" dataKey="present" stroke="#10B981" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                  <Line type="monotone" name="Terlambat" dataKey="late" stroke="#F59E0B" strokeWidth={3} dot={{ r: 4 }} />
                  <Line type="monotone" name="Absen/Alfa" dataKey="absent" stroke="#EF4444" strokeWidth={3} dot={{ r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        <div className="xl:col-span-1 bg-white border border-border rounded-lg p-5 shadow-sm space-y-4 flex flex-col">
          <div className="space-y-1 border-b border-border pb-3">
            <h3 className="text-sm font-bold text-navy flex items-center gap-1.5">
              <Clock size={18} className="text-primary" />
              Menunggu Validasi
            </h3>
          </div>
          <div className="flex-1 overflow-x-auto">
            <Table className="min-w-62.5">
              <TableHeader className="w-auto">
                <TableRow className="bg-bg/50">
                  <TableHead className="w-auto">Nama Siswa</TableHead>
                  <TableHead className="w-auto">Status</TableHead>
                  <TableHead className="w-auto">Waktu</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(!data.recent_activities || data.recent_activities.length === 0) ? (
                  <TableRow>
                    <TableCell colSpan={3} className="text-center text-text-muted">Tidak ada aktivitas menunggu validasi</TableCell>
                  </TableRow>
                ) : (
                  data.recent_activities.map((act, i) => (
                    <TableRow key={i}>
                      <TableCell className="font-semibold">{act.user}</TableCell>
                      <TableCell className="text-text">{act.action}</TableCell>
                      <TableCell className="text-xs text-text-muted">{act.time}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </div>
      </div>
    </div>
  );
}
function StudentAnalyticsPanel({ data }: { data: StudentDashboardData | GuardianDashboardData | null }) {
  const isGuardian = data?.role === "guardian";
  const { data: todayData, isLoading: isLoadingToday } = useTodayAttendanceQuery(!isGuardian);
  const [selectedChildIndex, setSelectedChildIndex] = useState(0);

  if (!data || (data.role !== 'student' && data.role !== 'guardian')) return null;

  if (isGuardian) {
    const guardianData = data as GuardianDashboardData;
    const studentsList = guardianData.students || [];
    const activeStudent = studentsList[selectedChildIndex] || studentsList[0];

    const activeAtt = activeStudent?.attendance_summary || { present: 0, late: 0, sick: 0, permission: 0, alfa: 0 };
    const activeJour = activeStudent?.journal_summary || { total_submitted: 0, approved: 0, pending: 0, rejected: 0 };

    return (
      <div className="space-y-6">
        {studentsList.length > 1 && (
          <GuardianStudentSelectorPills
            students={studentsList}
            selectedIndex={selectedChildIndex}
            onSelected={setSelectedChildIndex}
          />
        )}

        {activeStudent && (
          <GuardianHeroStatusCard studentData={activeStudent} isGuardian={true} />
        )}

        {/* Stat Cards for Active Student */}
        {activeStudent && (
          <div className="space-y-3">
            {studentsList.length > 1 && (
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-navy uppercase tracking-wider">
                  Ringkasan Statistik Activity PKL: <span className="text-primary font-bold">{activeStudent.student_name}</span>
                </h3>
              </div>
            )}
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard 
                title="Kehadiran Tepat Waktu" 
                value={`${activeAtt.present} Hari`} 
                icon={CheckCircle2} 
                scopeNote={studentsList.length > 1 ? `Presensi ${activeStudent.student_name}` : "Total Hadir (On Time)"}
              />
              <StatCard 
                title="Keterlambatan" 
                value={`${activeAtt.late} Hari`} 
                icon={Clock} 
                scopeNote={studentsList.length > 1 ? `Presensi ${activeStudent.student_name}` : "Total Terlambat"}
              />
              <StatCard 
                title="Izin & Sakit" 
                value={`${(activeAtt.sick ?? 0) + (activeAtt.permission ?? 0)} Hari`} 
                icon={CalendarCheck} 
                scopeNote={studentsList.length > 1 ? `Pengajuan ${activeStudent.student_name}` : "Sakit / Izin Resmi"}
              />
              <StatCard 
                title="Jurnal Disetujui" 
                value={`${activeJour.approved} Jurnal`} 
                icon={FileEdit} 
                scopeNote={`Total ${activeJour.total_submitted} jurnal diserahkan`}
              />
            </div>
          </div>
        )}
        
        {studentsList.length > 1 && (
          <div className="bg-white border border-border rounded-lg p-5 shadow-sm space-y-4">
            <div className="flex items-center gap-2 border-b border-bg pb-3">
              <TrendingUp size={18} className="text-primary" />
              <h3 className="text-sm font-bold text-navy">Rekapitulasi Perbandingan Anak Anda</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm border-collapse">
                <thead className="w-auto">
                  <tr className="border-b border-bg text-[10px] text-text-muted font-bold uppercase tracking-wider">
                    <th className="py-2.5 pr-4">Nama Anak</th>
                    <th className="py-2.5 px-4">Penempatan PKL</th>
                    <th className="py-2.5 px-4 text-center">Hadir Tepat Waktu</th>
                    <th className="py-2.5 px-4 text-center">Keterlambatan</th>
                    <th className="py-2.5 px-4 text-center">Sakit / Izin</th>
                    <th className="py-2.5 pl-4 text-center">Jurnal Disetujui</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-bg text-navy">
                  {studentsList.map((childData, idx) => {
                    const att = childData.attendance_summary || { present: 0, late: 0, sick: 0, permission: 0, alfa: 0 };
                    const jour = childData.journal_summary || { total_submitted: 0, approved: 0, pending: 0, rejected: 0 };

                    const pType = childData.placement?.placement_type;
                    let placementLabel = "-";
                    if (pType === "School") {
                      placementLabel = childData.placement?.school_name || "Sekolah";
                    } else if (pType === "Entrepreneurship") {
                      placementLabel = "Usaha/Wirausaha";
                    } else if (childData.placement) {
                      const comp = childData.placement.company_name ?? "";
                      const branch = childData.placement.branch_name ? ` (${childData.placement.branch_name})` : "";
                      placementLabel = comp ? `${comp}${branch}` : "-";
                    }

                    return (
                      <tr key={childData.student_name + idx} className="hover:bg-bg/20 transition-colors cursor-pointer" onClick={() => setSelectedChildIndex(idx)}>
                        <td className="py-3 pr-4 font-bold text-navy">{childData.student_name}</td>
                        <td className="py-3 px-4 font-semibold text-text">{placementLabel}</td>
                        <td className="py-3 px-4 font-bold text-center text-teal">{att.present} Hari</td>
                        <td className="py-3 px-4 font-bold text-center text-amber">{att.late} Hari</td>
                        <td className="py-3 px-4 font-bold text-center text-indigo">{(att.sick ?? 0) + (att.permission ?? 0)} Hari</td>
                        <td className="py-3 pl-4 font-bold text-center text-primary">{jour.approved} / {jour.total_submitted}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    );
  }

  // Murni logic render data untuk peran Siswa
  const studentData = data as StudentDashboardData;
  const att = studentData.attendance_summary || { present: 0, late: 0, sick: 0, permission: 0, alfa: 0 };
  const jour = studentData.journal_summary || { total_submitted: 0, approved: 0, pending: 0, rejected: 0 };
  const hasPlacement = !!studentData.placement;

  const isCheckedIn = !!todayData?.attendance?.check_in_at;
  const isCheckedOut = !!todayData?.attendance?.check_out_at;
  const isHoliday = todayData?.attendance?.attendance_status === "Holiday";
  const isOnLeave = ["Leave"].includes(todayData?.attendance?.attendance_status || "");

  const getPlacementName = () => {
    const type = studentData.placement?.placement_type;
    if (type === "School") {
      return studentData.placement?.school_name || "Sekolah (Internal)";
    }
    if (type === "Entrepreneurship") {
      return "Wirausaha (Mandiri)";
    }
    return studentData.placement?.company_name || "-";
  };

  const getPlacementBranch = () => {
    const type = studentData.placement?.placement_type;
    if (type === "School") {
      return "Internal Sekolah";
    }
    return studentData.placement?.branch_name || "-";
  };

  const getPlacementLabel = () => {
    const type = studentData.placement?.placement_type;
    if (type === "School") return "Instansi Penempatan";
    if (type === "Entrepreneurship") return "Jenis Penempatan";
    return "Perusahaan / Industri";
  };

  const translatePlacementType = (type?: string) => {
    if (!type) return "-";
    const types: Record<string, string> = {
      Industry: "Industri / DUDI",
      School: "Sekolah (Internal)",
      Entrepreneurship: "Wirausaha (Mandiri)",
    };
    return types[type] || type;
  };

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
                <p className="text-xs text-text-muted mb-1 uppercase font-semibold">{getPlacementLabel()}</p>
                <p className="font-semibold text-navy">{getPlacementName()}</p>
              </div>
              <div>
                <p className="text-xs text-text-muted mb-1 uppercase font-semibold">Lokasi / Cabang</p>
                <p className="font-semibold text-navy">{getPlacementBranch()}</p>
              </div>
              <div>
                <p className="text-xs text-text-muted mb-1 uppercase font-semibold">Tanggal Mulai</p>
                <p className="font-semibold text-navy">{studentData.placement?.start_date}</p>
              </div>
              <div>
                <p className="text-xs text-text-muted mb-1 uppercase font-semibold">Tanggal Berakhir</p>
                <p className="font-semibold text-navy">{studentData.placement?.end_date}</p>
              </div>
            </div>
          </div>
        )}

        {hasPlacement && (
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
                  <span className="font-medium text-navy">
                    {translatePlacementType(studentData.placement?.placement_type || todayData?.placement_type)}
                  </span>
                </div>
                <div className="flex justify-between border-b border-border pb-2">
                  <span className="text-text-muted">Jam Masuk</span>
                  <span className="font-medium text-navy">{todayData?.work_schedule?.work_start_time || "-"}</span>
                </div>
                <div className="flex justify-between border-b border-border pb-2">
                  <span className="text-text-muted">Jam Pulang</span>
                  <span className="font-medium text-navy">{todayData?.work_schedule?.work_end_time || "-"}</span>
                </div>
                <div className="flex justify-between border-b border-border pb-2">
                  <span className="text-text-muted">Toleransi Terlambat</span>
                  <span className="font-medium text-warning font-mono">{todayData?.work_schedule?.late_after || "-"}</span>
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
        <Link href="/dashboard/general/attendances" className="bg-white border border-border hover:bg-bg rounded-lg p-4 flex flex-col items-center justify-center gap-2 transition-colors shadow-sm text-navy">
          <IconClipboardList size={24} className="text-primary" />
          <span className="font-semibold text-sm">Riwayat Absen</span>
        </Link>
        <Link href="/dashboard/general/journals/create" className="bg-white border border-border hover:bg-bg rounded-lg p-4 flex flex-col items-center justify-center gap-2 transition-colors shadow-sm text-navy">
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



