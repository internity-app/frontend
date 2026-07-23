"use client";

import React, { useMemo, useState, useEffect } from "react";
import { 
  Calendar, 
  Users, 
  Building, 
  ArrowRight, 
  ShieldCheck, 
  UserCheck, 
  MapPin, 
  Clock, 
  RefreshCw,
  CheckCircle2,
  FileEdit,
  TrendingUp,
  Award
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

export default function SchoolDashboardView({ user, hasRole, hasPermission, authLoading }: SchoolDashboardViewProps) {
  const [allYears, setAllYears] = useState<any[]>([]);
  const [allPeriods, setAllPeriods] = useState<any[]>([]);
  const [allStudents, setAllStudents] = useState<any[]>([]);
  const [allCompanies, setAllCompanies] = useState<any[]>([]);
  const [allPlacements, setAllPlacements] = useState<any[]>([]);
  const [allSupervisors, setAllSupervisors] = useState<any[]>([]);
  const [allMajors, setAllMajors] = useState<any[]>([]);
  const [allClasses, setAllClasses] = useState<any[]>([]);
  const [dashboardData, setDashboardData] = useState<any>(null);

  const [pendingCount, setPendingCount] = useState(0);
  const [approvedCount, setApprovedCount] = useState(0);
  const [revisionCount, setRevisionCount] = useState(0);
  const [rejectedCount, setRejectedCount] = useState(0);

  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (authLoading) return;

    let isMounted = true;
    const fetchDashboardData = async () => {
      try {
        setIsLoading(true);
        
        const [
          yearsRes,
          periodsRes,
          studentsRes,
          companiesRes,
          placementsRes,
          supervisorsRes,
          majorsRes,
          classesRes,
          dashboardRes
        ] = await Promise.all([
          api.get("/v1/school/academic-years", { params: { per_page: 10 } }),
          api.get("/v1/school/internship-periods", { params: { per_page: 10 } }),
          api.get("/v1/school/students", { params: { per_page: 10 } }),
          api.get("/v1/school/companies", { params: { per_page: 10 } }),
          api.get("/v1/school/placements", { params: { per_page: 10 } }),
          api.get("/v1/school/supervisors", { params: { per_page: 10 } }),
          api.get("/v1/school/majors", { params: { per_page: 10 } }),
          api.get("/v1/school/classes", { params: { per_page: 10 } }),
          api.get("/v1/dashboard")
        ]);

        if (!isMounted) return;

        const resolvedYears = yearsRes.data?.data || [];
        const resolvedPeriods = periodsRes.data?.data || [];
        const resolvedStudents = studentsRes.data?.data || [];
        const resolvedCompanies = companiesRes.data?.data || [];
        const resolvedPlacements = placementsRes.data?.data || [];
        const resolvedSupervisors = supervisorsRes.data?.data?.data || supervisorsRes.data?.data || [];
        const resolvedMajors = majorsRes.data?.data?.data || majorsRes.data?.data || [];
        const resolvedClasses = classesRes.data?.data?.data || classesRes.data?.data || [];
        const resolvedDashboard = dashboardRes.data?.data || dashboardRes.data || null;

        setAllYears(resolvedYears);
        setAllPeriods(resolvedPeriods);
        setAllStudents(resolvedStudents);
        setAllCompanies(resolvedCompanies);
        setAllPlacements(resolvedPlacements);
        setAllSupervisors(resolvedSupervisors);
        setAllMajors(resolvedMajors);
        setAllClasses(resolvedClasses);
        setDashboardData(resolvedDashboard);

        const isSchoolUser = hasRole("Super Admin") || hasRole("Hubin") || hasRole("Kepala Sekolah") || hasRole("Kaprog/Kaprodi") || hasRole("Wali Kelas") || hasRole("Pembimbing Sekolah");
        if (isSchoolUser) {
          const managedMajor = resolvedMajors.find((m: any) => m.name === user?.profile?.major_name);
          const managedClass = resolvedClasses.find((c: any) => c.name === user?.profile?.class_name);
          
          const isKaprog = hasRole("Kaprog/Kaprodi");
          const isWaliKelas = hasRole("Wali Kelas");
          
          const journalFilters: any = {};
          if (isKaprog && managedMajor) journalFilters.major_id = managedMajor.id;
          if (isWaliKelas && managedClass) journalFilters.class_id = managedClass.id;

          const fetchCountSafe = async (status: string) => {
            try {
              const res = await api.get("/v1/school/reports/daily-reports", {
                params: { ...journalFilters, report_status: status, per_page: 10 }
              });
              return res.data?.data?.meta?.total || res.data?.meta?.total || res.data?.total || 0;
            } catch (err) {
              console.warn(`Failed to fetch daily report count for status ${status}:`, err);
              return 0;
            }
          };

          const [pendingTotal, approvedTotal, revisionTotal, rejectedTotal] = await Promise.all([
            fetchCountSafe("Submitted"),
            fetchCountSafe("Approved"),
            fetchCountSafe("Revision"),
            fetchCountSafe("Rejected")
          ]);

          if (isMounted) {
            setPendingCount(pendingTotal);
            setApprovedCount(approvedTotal);
            setRevisionCount(revisionTotal);
            setRejectedCount(rejectedTotal);
          }
        }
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

  const isSuperAdmin = hasRole("Super Admin");
  const isHubin = hasRole("Hubin");
  const isKepalaSekolah = hasRole("Kepala Sekolah");
  const isKaprog = hasRole("Kaprog/Kaprodi");
  const isWaliKelas = hasRole("Wali Kelas");
  const isPembimbing = hasRole("Pembimbing Sekolah");

  const managedMajor = allMajors.find((m: any) => m.name === user?.profile?.major_name);
  const managedClass = allClasses.find((c: any) => c.name === user?.profile?.class_name);

  let scopeNote = "";
  let filteredStudents = allStudents;
  let filteredPlacements = allPlacements;

  if (isSuperAdmin || isHubin || isKepalaSekolah) {
    scopeNote = "Seluruh Sekolah";
    filteredStudents = allStudents;
    filteredPlacements = allPlacements;
  } else if (isKaprog) {
    scopeNote = managedMajor ? `Jurusan: ${managedMajor.name}` : "Jurusan Anda";
    if (managedMajor) {
      const managedClassIds = allClasses
        .filter((c: any) => c.major?.id === managedMajor.id)
        .map((c: any) => c.id);
      filteredStudents = allStudents.filter((s: any) => managedClassIds.includes(s.class?.id));
      filteredPlacements = allPlacements.filter((p: any) => p.student?.class && managedClassIds.includes(p.student.class.id));
    } else {
      filteredStudents = [];
      filteredPlacements = [];
    }
  } else if (isWaliKelas) {
    const className = user?.profile?.class_name;
    scopeNote = className ? `Kelas: ${className}` : "Kelas Anda";
    if (className) {
      filteredStudents = allStudents.filter((s: any) => s.class?.name === className);
      filteredPlacements = allPlacements.filter((p: any) => p.student?.class?.name === className);
    } else {
      filteredStudents = [];
      filteredPlacements = [];
    }
  } else if (isPembimbing) {
    const loggedInSupervisor = allSupervisors.find(
      (s: any) =>
        s.user_id === user?.id ||
        s.user?.id === user?.id ||
        (user?.profile?.nip && s.employee_number === user.profile.nip)
    );
    scopeNote = "Siswa Bimbingan";
    if (loggedInSupervisor) {
      const myPlacements = allPlacements.filter(
        (p: any) => p.school_supervisor?.id === loggedInSupervisor.id || p.school_supervisor_id === loggedInSupervisor.id
      );
      const studentIds = myPlacements.map((p: any) => p.student?.id).filter(Boolean);
      filteredStudents = allStudents.filter((s: any) => studentIds.includes(s.id));
      filteredPlacements = myPlacements;
    } else {
      filteredStudents = [];
      filteredPlacements = [];
    }
  }

  const attendanceRate = dashboardData?.overall_attendance_rate ?? 100.0;
  const totalJournalsCount = pendingCount + approvedCount + revisionCount + rejectedCount;

  const companyRankings = useMemo(() => {
    if (allCompanies.length === 0) return [];
    
    const counts: Record<number, number> = {};
    filteredPlacements.forEach((p: any) => {
      if (p.company?.id && p.status === "Active") {
        counts[p.company.id] = (counts[p.company.id] || 0) + 1;
      }
    });

    return allCompanies.map((c: any) => {
      const activeCount = counts[c.id] || 0;
      const quota = c.student_quota || 0;
      const usedPercentage = quota > 0 ? Math.min(100, Math.round((activeCount / quota) * 100)) : 0;
      return {
        id: c.id,
        name: c.name,
        activeCount,
        quota,
        usedPercentage
      };
    })
    .sort((a: any, b: any) => b.activeCount - a.activeCount || b.quota - a.quota)
    .slice(0, 5);
  }, [allCompanies, filteredPlacements]);

  const activeStudentsCount = filteredStudents.filter((s: any) => s.status === "Active").length;
  const activePlacementsCount = filteredPlacements.filter((p: any) => p.status === "Active").length;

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

  const activeYearName = allYears.find((y: any) => y.is_active)?.name || "-";
  const activePeriodName = allPeriods.find((p: any) => p.is_active)?.name || "-";
  const academicPeriodText = activeYearName !== "-" || activePeriodName !== "-" 
    ? `${activeYearName} - ${activePeriodName}` 
    : "Tidak ada";

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Welcome Banner Card */}
      <div className="relative overflow-hidden rounded-xl bg-linear-to-r from-primary to-zinc-900 p-6 md:p-8 text-white shadow-md">
        <div className="relative z-10 max-w-2xl space-y-4">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-secondary/20 border border-secondary/30 text-secondary text-[10px] font-bold uppercase tracking-wider">
            <ShieldCheck size={12} />
            <span>Sektor PKL Aktif</span>
          </div>
          <div className="space-y-1">
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">
              Selamat datang kembali, {user?.full_name || "Pengguna"}
            </h1>
            <p className="text-xs md:text-sm text-zinc-300 leading-relaxed">
              Anda masuk sebagai <span className="font-semibold text-white">{primaryRole}</span>. Kelola dan pantau seluruh pelaporan jurnal, presensi geofencing, dan rekap nilai prakerin dalam satu portal terintegrasi.
            </p>
          </div>
        </div>
        <div className="absolute -right-16 -top-16 h-48 w-48 rounded-full bg-secondary/10 blur-xl pointer-events-none"></div>
        <div className="absolute -right-32 -bottom-32 h-64 w-64 rounded-full bg-primary/20 blur-2xl pointer-events-none"></div>
      </div>

      {/* Stats Cards Overview */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard 
          title="Tahun & Periode PKL" 
          value={academicPeriodText} 
          icon={Calendar} 
          scopeNote="Periode Berjalan"
        />
        <StatCard 
          title="Siswa Terdaftar" 
          value={`${activeStudentsCount} Siswa`} 
          icon={Users} 
          scopeNote={scopeNote}
        />
        <StatCard 
          title="Perusahaan Mitra DUDI" 
          value={`${allCompanies.length} Perusahaan`} 
          icon={Building} 
          scopeNote="Mitra Terverifikasi"
        />
        <StatCard 
          title="Total Penempatan Siswa" 
          value={`${activePlacementsCount} Penempatan`} 
          icon={UserCheck} 
          scopeNote={scopeNote}
        />
      </div>

      {/* Quick Actions Links */}
      {(isSuperAdmin || isHubin) && (
        <div className="space-y-3 pt-2">
          <h2 className="text-base md:text-lg font-bold text-zinc-900 tracking-tight">Aksi Cepat & Navigasi Operasional</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Link href="/dashboard/placements/create" className="group block rounded-lg border border-zinc-200 bg-white p-5 hover:border-primary hover:shadow-md transition duration-200 cursor-pointer">
              <div className="flex items-center justify-between">
                <span className="font-bold text-zinc-900 group-hover:text-primary transition text-sm">Plotting Siswa Baru</span>
                <ArrowRight size={16} className="text-zinc-400 group-hover:translate-x-1 group-hover:text-primary transition" />
              </div>
              <p className="text-xs text-zinc-500 mt-2 leading-relaxed">Tugaskan siswa ke mitra perusahaan dan pembimbing.</p>
            </Link>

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
      )}

      {/* Analytics Visualization Section */}
      <div className="space-y-4 pt-4">
        <h2 className="text-base md:text-lg font-bold text-zinc-900 tracking-tight">Ringkasan Operational & Widget Progress</h2>
        
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Widget 1: Status Jurnal Bimbingan */}
          <div className="bg-white border border-zinc-200 rounded-xl p-5 shadow-xs flex flex-col justify-between">
            <div className="space-y-1">
              <h3 className="text-sm font-bold text-zinc-900 uppercase tracking-wider flex items-center gap-1.5">
                <FileEdit size={16} className="text-primary" />
                Status Jurnal Bimbingan ({totalJournalsCount})
              </h3>
              <p className="text-sm text-zinc-500 leading-normal">Status validasi jurnal harian siswa ({scopeNote}).</p>
            </div>

            <div className="space-y-3 my-4">
              {/* Pending / Submitted */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-sm font-bold text-zinc-700">
                  <span className="flex items-center gap-1.5"><Clock size={14} className="text-amber-500" /> Belum Divalidasi</span>
                  <span>{pendingCount}</span>
                </div>
                <div className="w-full bg-zinc-100 rounded-full h-2 shadow-inner">
                  <div className="bg-amber-500 h-2 rounded-full transition-all duration-300" style={{ width: `${totalJournalsCount > 0 ? (pendingCount / totalJournalsCount) * 100 : 0}%` }}></div>
                </div>
              </div>
              
              {/* Approved */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-sm font-bold text-zinc-700">
                  <span className="flex items-center gap-1.5"><CheckCircle2 size={14} className="text-emerald-600" /> Disetujui Pembimbing</span>
                  <span>{approvedCount}</span>
                </div>
                <div className="w-full bg-zinc-100 rounded-full h-2 shadow-inner">
                  <div className="bg-emerald-600 h-2 rounded-full transition-all duration-300" style={{ width: `${totalJournalsCount > 0 ? (approvedCount / totalJournalsCount) * 100 : 0}%` }}></div>
                </div>
              </div>

              {/* Revision */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-sm font-bold text-zinc-700">
                  <span className="flex items-center gap-1.5"><FileEdit size={14} className="text-blue-500" /> Perlunya Revisi</span>
                  <span>{revisionCount}</span>
                </div>
                <div className="w-full bg-zinc-100 rounded-full h-2 shadow-inner">
                  <div className="bg-blue-600 h-2 rounded-full transition-all duration-300" style={{ width: `${totalJournalsCount > 0 ? (revisionCount / totalJournalsCount) * 100 : 0}%` }}></div>
                </div>
              </div>
            </div>

            <div className="pt-2 border-t border-zinc-100 text-sm text-zinc-500 font-semibold leading-relaxed flex items-center justify-between">
              <span>Total Laporan Masuk</span>
              <span className="font-black text-zinc-800">{totalJournalsCount} Jurnal</span>
            </div>
          </div>

          {/* Widget 2: Rasio Absensi Sekolah & Ranking Perusahaan Mitra */}
          <div className="bg-white border border-zinc-200 rounded-xl p-5 shadow-xs flex flex-col justify-between col-span-1 lg:col-span-2">
            <div className="space-y-1">
              <h3 className="text-sm font-bold text-zinc-900 uppercase tracking-wider flex items-center gap-1.5">
                <TrendingUp size={16} className="text-primary" />
                Rasio Kehadiran & Distribusi Perusahaan Mitra (Top 5)
              </h3>
              <p className="text-sm text-zinc-500 leading-normal">Persentase rata-rata kehadiran geofence & penyerapan kuota siswa di instansi mitra.</p>
            </div>

            <div className="my-4 overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nama Perusahaan Mitra</TableHead>
                    <TableHead>Siswa Magang</TableHead>
                    <TableHead>Kuota DUDI</TableHead>
                    <TableHead className="w-32">Penggunaan Kuota</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {companyRankings.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={4} className="py-6 text-center text-zinc-400 italic text-sm">Belum ada penempatan siswa aktif pada instansi mitra.</TableCell>
                    </TableRow>
                  ) : (
                    companyRankings.map((c: any) => (
                      <TableRow key={c.id}>
                        <TableCell className="font-bold text-zinc-900 text-sm">{c.name}</TableCell>
                        <TableCell className="font-semibold text-zinc-600 text-sm">{c.activeCount} Siswa</TableCell>
                        <TableCell className="font-mono text-zinc-500 text-sm">{c.quota > 0 ? `${c.quota} Siswa` : "Tanpa Kuota"}</TableCell>
                        <TableCell>
                          <div className="w-full bg-zinc-150 rounded-full h-2 overflow-hidden shadow-inner">
                            <div className="bg-primary h-2 rounded-full" style={{ width: `${c.usedPercentage}%` }}></div>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>

            <div className="pt-2 border-t border-zinc-100 flex items-center justify-between text-sm font-semibold text-zinc-500">
              <span>Tingkat Kehadiran Presensi Seluruh Siswa</span>
              <span className="font-black text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">{attendanceRate}%</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
