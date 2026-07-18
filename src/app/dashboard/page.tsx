"use client";

import React, { useMemo } from "react";
import { useAuth } from "@/context/AuthContext";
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
  Building2,
  CheckCircle2,
  AlertCircle,
  FileEdit,
  TrendingUp,
  Award
} from "lucide-react";
import StatCard from "@/components/ui/StatCard";
import Link from "next/link";

// Import Query Hooks
import { useAllAcademicYearsQuery, useAllInternshipPeriodsQuery } from "@/hooks/queries/useAcademicQueries";
import { useAllStudentsQuery, usePlacementsQuery, useAllCompaniesQuery } from "@/hooks/queries/usePlacementQueries";
import { useSupervisorsQuery, useAllMajorsQuery, useAllClassesQuery } from "@/hooks/queries/useClassQueries";
import { useDashboardQuery } from "@/hooks/queries/useDashboardQueries";
import { useDailyReportReportQuery } from "@/hooks/queries/useReportQueries";

// Import Company specific hooks
import { 
  useAllCompanyBranchesQuery, 
  useAllCompanySupervisorsQuery, 
  useCompanyAllocationsQuery 
} from "@/hooks/queries/useCompanyQueries";
import { useCompanyDetailQuery } from "@/hooks/queries/useClassQueries";

export default function DashboardPage() {
  const { user, hasRole, isLoading: authLoading } = useAuth();

  const companyId = user?.profile?.company_id;
  const isAdminPerusahaan = hasRole("Admin Perusahaan");

  // =========================================================
  //  1. COMPANY ADMIN STATS & QUERIES
  // =========================================================
  const { data: companyDetail, isLoading: isCompLoading } = useCompanyDetailQuery(
    companyId, 
    !authLoading && !!companyId && isAdminPerusahaan
  );
  
  const { data: branches = [], isLoading: isBranchesLoading } = useAllCompanyBranchesQuery(
    companyId, 
    !authLoading && !!companyId && isAdminPerusahaan
  );
  
  const { data: supervisors = [], isLoading: isSupervisorsLoading } = useAllCompanySupervisorsQuery(
    companyId, 
    !authLoading && !!companyId && isAdminPerusahaan
  );
  
  const { data: activePlacementsResult, isLoading: isAllocationsLoading } = useCompanyAllocationsQuery(
    1, 
    "Active", 
    companyId, 
    !authLoading && !!companyId && isAdminPerusahaan
  );
  const companyActivePlacementsCount = activePlacementsResult?.pagination?.total || 0;

  const isLoadingCompanyStats = isCompLoading || isBranchesLoading || isSupervisorsLoading || isAllocationsLoading;

  // =========================================================
  //  2. SCHOOL ADMIN STATS & QUERIES
  // =========================================================
  const { data: allYears = [], isLoading: isYearsLoading } = useAllAcademicYearsQuery(
    !authLoading && !isAdminPerusahaan
  );
  const { data: allPeriods = [], isLoading: isPeriodsLoading } = useAllInternshipPeriodsQuery(
    !authLoading && !isAdminPerusahaan
  );
  const { data: allStudents = [], isLoading: isStudentsLoading } = useAllStudentsQuery(
    !authLoading && !isAdminPerusahaan
  );
  const { data: allCompanies = [], isLoading: isCompaniesLoading } = useAllCompaniesQuery(
    !authLoading && !isAdminPerusahaan
  );
  
  const { data: placementsResult, isLoading: isPlacementsLoading } = usePlacementsQuery(
    1,
    1000,
    "",
    "",
    "",
    "",
    "",
    !authLoading && !isAdminPerusahaan
  );
  const allPlacements = placementsResult?.data || [];

  const { data: allSupervisors = [] } = useSupervisorsQuery(!authLoading && !isAdminPerusahaan);
  const { data: allMajors = [] } = useAllMajorsQuery(!authLoading && !isAdminPerusahaan);
  const { data: allClassesResult } = useAllClassesQuery(!authLoading && !isAdminPerusahaan);
  const allClasses = allClassesResult?.data || allClassesResult || [];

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

  // 1. Fetch dashboard data (attendance rate, etc.)
  const { data: dashboardData } = useDashboardQuery(!authLoading && !isAdminPerusahaan);
  const attendanceRate = dashboardData?.overall_attendance_rate ?? 100.0;

  // 2. Fetch journal counts dynamically based on role
  const journalFilters: any = {};
  if (isKaprog && managedMajor) journalFilters.major_id = managedMajor.id;
  if (isWaliKelas && managedClass) journalFilters.class_id = managedClass.id;

  const isSchoolUser = !authLoading && !isAdminPerusahaan;
  
  const { data: pendingJournals } = useDailyReportReportQuery({ ...journalFilters, report_status: "Submitted" }, 1, 1, isSchoolUser);
  const { data: approvedJournals } = useDailyReportReportQuery({ ...journalFilters, report_status: "Approved" }, 1, 1, isSchoolUser);
  const { data: revisionJournals } = useDailyReportReportQuery({ ...journalFilters, report_status: "Revision" }, 1, 1, isSchoolUser);
  const { data: rejectedJournals } = useDailyReportReportQuery({ ...journalFilters, report_status: "Rejected" }, 1, 1, isSchoolUser);

  const pendingCount = pendingJournals?.meta?.total || 0;
  const approvedCount = approvedJournals?.meta?.total || 0;
  const revisionCount = revisionJournals?.meta?.total || 0;
  const rejectedCount = rejectedJournals?.meta?.total || 0;
  const totalJournalsCount = pendingCount + approvedCount + revisionCount + rejectedCount;

  // 3. Compute top 5 company rankings client-side based on filteredPlacements
  const companyRankings = useMemo(() => {
    if (allCompanies.length === 0) return [];
    
    // Count placements per company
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
    .slice(0, 5); // top 5
  }, [allCompanies, filteredPlacements]);

  const activeStudentsCount = filteredStudents.filter((s: any) => s.status === "Active").length;
  const activePlacementsCount = filteredPlacements.filter((p: any) => p.status === "Active").length;

  const isLoadingSchoolStats = isYearsLoading || isPeriodsLoading || isStudentsLoading || isCompaniesLoading || isPlacementsLoading;

  // =========================================================
  //  LOADING RENDER
  // =========================================================
  if (authLoading || (isAdminPerusahaan && companyId && isLoadingCompanyStats) || (!isAdminPerusahaan && isLoadingSchoolStats)) {
    return (
      <div className="flex h-[50vh] flex-col items-center justify-center space-y-3">
        <RefreshCw size={32} className="text-primary animate-spin" />
        <span className="text-sm font-bold text-zinc-500">Memuat data dasbor...</span>
      </div>
    );
  }

  const primaryRole = user?.roles && user.roles.length > 0
    ? (typeof user.roles[0] === "string" ? user.roles[0] : (user.roles[0] as any).name)
    : "Peran Pengguna";

  // =========================================================
  //  A. COMPANY ADMIN DASHBOARD VIEW
  // =========================================================
  if (isAdminPerusahaan) {
    if (!companyId) {
      return (
        <div className="space-y-6 animate-in fade-in duration-200">
          {/* Welcome Banner Card */}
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

          {/* Missing Company Warning */}
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-6 shadow-sm flex items-start gap-4">
            <Building2 size={32} className="text-amber-600 shrink-0 mt-0.5" />
            <div className="space-y-1.5">
              <h3 className="text-base font-bold text-amber-800">Akun Belum Tertaut Perusahaan</h3>
              <p className="text-sm text-amber-700 leading-relaxed">
                Akun Administrator Perusahaan Anda belum dikaitkan dengan profil mitra DUDI mana pun di database sekolah. 
                Untuk sementara waktu Anda tidak dapat melihat metrik instansi atau mengelola penempatan siswa.
              </p>
              <p className="text-xs text-amber-600 font-semibold mt-1">
                Silakan hubungi staf Hubin/Kaprog sekolah untuk mendaftarkan mitra industri Anda dan menautkan akun Anda.
              </p>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="space-y-6 animate-in fade-in duration-200">
        {/* Welcome Banner Card */}
        <div className="relative overflow-hidden rounded-xl bg-linear-to-r from-primary to-zinc-900 p-6 md:p-8 text-white shadow-md">
          <div className="relative z-10 max-w-2xl space-y-4">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 text-[10px] font-bold uppercase tracking-wider">
              <Building2 size={12} />
              <span>{companyDetail?.name || "Perusahaan Mitra"}</span>
            </div>
            <div className="space-y-1">
              <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">
                Selamat datang, {user?.full_name || "Administrator"}
              </h1>
              <p className="text-xs md:text-sm text-zinc-300 leading-relaxed">
                Portal Manajemen Mitra PKL untuk <span className="font-semibold text-white">{companyDetail?.name}</span>. 
                Gunakan menu di bawah untuk mengelola kantor cabang, konfigurasi shift kerja, mendaftarkan rekan pembimbing, dan memantau penempatan siswa.
              </p>
            </div>
          </div>
          <div className="absolute -right-16 -top-16 h-48 w-48 rounded-full bg-emerald-500/10 blur-xl pointer-events-none"></div>
          <div className="absolute -right-32 -bottom-32 h-64 w-64 rounded-full bg-primary/20 blur-2xl pointer-events-none"></div>
        </div>

        {/* Company Stats Overview */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard 
            title="Instansi Mitra" 
            value={companyDetail?.name || "-"} 
            icon={Building} 
          />
          <StatCard 
            title="Kuota Penerimaan" 
            value={`${companyDetail?.student_quota || 0} Siswa`} 
            icon={Calendar} 
          />
          <StatCard 
            title="Siswa PKL Aktif" 
            value={`${companyActivePlacementsCount} Siswa`} 
            icon={UserCheck} 
            scopeNote="Sedang Magang"
          />
          <StatCard 
            title="Cabang & Pembimbing" 
            value={`${branches.length} Cabang / ${supervisors.length} Staf`} 
            icon={Users} 
          />
        </div>

        {/* Quick Navigation Cards */}
        <div className="space-y-3 pt-2">
          <h2 className="text-base md:text-lg font-bold text-zinc-900 tracking-tight">Kelola Operasional Perusahaan</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            
            <Link 
              href="/dashboard/company/branches"
              className="group block rounded-lg border border-zinc-200 bg-white p-5 hover:border-primary hover:shadow-md transition duration-200 cursor-pointer"
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-zinc-900 group-hover:text-primary transition text-sm">Cabang & Geofence</span>
                <ArrowRight size={16} className="text-zinc-400 group-hover:translate-x-1 group-hover:text-primary transition" />
              </div>
              <p className="text-xs text-zinc-500 mt-2 leading-relaxed">
                Daftarkan alamat cabang operasional dan radius GPS lokasi absensi siswa.
              </p>
            </Link>

            <Link 
              href="/dashboard/company/shifts"
              className="group block rounded-lg border border-zinc-200 bg-white p-5 hover:border-primary hover:shadow-md transition duration-200 cursor-pointer"
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-zinc-900 group-hover:text-primary transition text-sm">Shift & Jam Kerja</span>
                <ArrowRight size={16} className="text-zinc-400 group-hover:translate-x-1 group-hover:text-primary transition" />
              </div>
              <p className="text-xs text-zinc-500 mt-2 leading-relaxed">
                Atur jadwal hari kerja beserta toleransi keterlambatan presensi harian.
              </p>
            </Link>

            <Link 
              href="/dashboard/company/staffs"
              className="group block rounded-lg border border-zinc-200 bg-white p-5 hover:border-primary hover:shadow-md transition duration-200 cursor-pointer"
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-zinc-900 group-hover:text-primary transition text-sm">Kelola Staf & Pembimbing</span>
                <ArrowRight size={16} className="text-zinc-400 group-hover:translate-x-1 group-hover:text-primary transition" />
              </div>
              <p className="text-xs text-zinc-500 mt-2 leading-relaxed">
                Daftarkan rekan instruktur pembimbing industri di perusahaan Anda.
              </p>
            </Link>

            <Link 
              href="/dashboard/company/allocations"
              className="group block rounded-lg border border-zinc-200 bg-white p-5 hover:border-primary hover:shadow-md transition duration-200 cursor-pointer"
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-zinc-900 group-hover:text-primary transition text-sm">Alokasi & Penugasan Siswa</span>
                <ArrowRight size={16} className="text-zinc-400 group-hover:translate-x-1 group-hover:text-primary transition" />
              </div>
              <p className="text-xs text-zinc-500 mt-2 leading-relaxed">
                Tugaskan siswa PKL ke cabang penempatan, pembimbing lapangan, dan jadwal kerja.
              </p>
            </Link>

          </div>
        </div>
      </div>
    );
  }

  // =========================================================
  //  B. SCHOOL ADMIN DASHBOARD VIEW
  // =========================================================
  const activeYearName = allYears.find((y: any) => y.is_active)?.name || "-";
  const activePeriodName = allPeriods.find((p: any) => p.is_active)?.name || "-";
  const academicPeriodText = activeYearName !== "-" || activePeriodName !== "-" 
    ? `${activeYearName} - ${activePeriodName}` 
    : "Tidak ada";

  

  return (
    <div className="space-y-6">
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

      {/* Stats Overview */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard 
          title="Tahun Ajaran & Periode" 
          value={academicPeriodText} 
          icon={Calendar} 
        />
        <StatCard 
          title="Jumlah Siswa Aktif" 
          value={`${activeStudentsCount} Siswa`} 
          icon={Users} 
          scopeNote={scopeNote}
        />
        <StatCard 
          title="Siswa PKL Aktif" 
          value={`${activePlacementsCount} Siswa`} 
          icon={UserCheck} 
          scopeNote={scopeNote}
        />
        <StatCard 
          title="Mitra Perusahaan" 
          value={`${allCompanies.length} Perusahaan`} 
          icon={Building} 
        />
      </div>

      {/* Quick Navigation Cards */}
      <div className="space-y-3 pt-2">
        <h2 className="text-base md:text-lg font-bold text-zinc-900 tracking-tight">Navigasi Cepat Modul</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Link 
            href="/dashboard/placements"
            className="group block rounded-lg border border-zinc-200 bg-white p-5 hover:border-secondary hover:shadow-md transition duration-200 cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <span className="font-bold text-zinc-900 group-hover:text-secondary transition text-sm">Penempatan & Plotting</span>
              <ArrowRight size={16} className="text-zinc-400 group-hover:translate-x-1 group-hover:text-secondary transition" />
            </div>
            <p className="text-xs text-zinc-500 mt-2 leading-relaxed">
              Petakan siswa magang ke DUDI mitra dan tentukan guru pembimbing sekolah.
            </p>
          </Link>

          <Link 
            href="/dashboard/school-users"
            className="group block rounded-lg border border-zinc-200 bg-white p-5 hover:border-secondary hover:shadow-md transition duration-200 cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <span className="font-bold text-zinc-900 group-hover:text-secondary transition text-sm">Setup Pengguna Sekolah</span>
              <ArrowRight size={16} className="text-zinc-400 group-hover:translate-x-1 group-hover:text-secondary transition" />
            </div>
            <p className="text-xs text-zinc-500 mt-2 leading-relaxed">
              Kelola akun staf civitas sekolah mulai dari Hubin, Kaprog, hingga Wali Kelas.
            </p>
          </Link>

          <Link 
            href="/dashboard/assessment-templates"
            className="group block rounded-lg border border-zinc-200 bg-white p-5 hover:border-secondary hover:shadow-md transition duration-200 cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <span className="font-bold text-zinc-900 group-hover:text-secondary transition text-sm">Template Penilaian PKL</span>
              <ArrowRight size={16} className="text-zinc-400 group-hover:translate-x-1 group-hover:text-secondary transition" />
            </div>
            <p className="text-xs text-zinc-500 mt-2 leading-relaxed">
              Rancang kriteria & aspek penilaian PKL spesifik berdasarkan Program Keahlian.
            </p>
          </Link>
        </div>
      </div>

      {/* Analitik & Pemantauan Section */}
      <div className="space-y-4 pt-4">
        <h2 className="text-base md:text-lg font-bold text-zinc-900 tracking-tight">Analitik & Pemantauan ({scopeNote})</h2>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Card 1: Persentase Kehadiran */}
          <div className="bg-white border border-zinc-200 rounded-xl p-5 shadow-xs flex flex-col justify-between">
            <div className="space-y-1">
              <h3 className="text-sm font-bold text-zinc-900 uppercase tracking-wider flex items-center gap-1.5">
                <TrendingUp size={16} className="text-primary" />
                Rasio Kehadiran Siswa
              </h3>
              <p className="text-sm text-zinc-500 leading-normal">
                Persentase rata-rata kehadiran geofencing siswa aktif.
              </p>
            </div>
            
            <div className="py-6 flex flex-col items-center justify-center">
              {/* Sleek Radial Progress representation with Tailwind */}
              <div className="relative h-28 w-28 flex items-center justify-center rounded-full bg-zinc-50 border-4 border-zinc-100 shadow-inner">
                <span className="text-2xl font-black text-zinc-950">
                  {attendanceRate}%
                </span>
              </div>
              <span className="text-sm font-semibold text-zinc-600 mt-3 text-center">
                {attendanceRate >= 90 ? "Sangat Baik 🌟" : attendanceRate >= 80 ? "Cukup Baik 👍" : "Perlu Evaluasi ⚠️"}
              </span>
            </div>

            <div className="pt-3 border-t border-zinc-100">
              <div className="w-full bg-zinc-100 rounded-full h-2.5 overflow-hidden shadow-inner">
                <div 
                  className="bg-primary h-2.5 rounded-full transition-all duration-500" 
                  style={{ width: `${attendanceRate}%` }}
                ></div>
              </div>
            </div>
          </div>

          {/* Card 2: Status Jurnal Harian (Bar Chart) */}
          <div className="bg-white border border-zinc-200 rounded-xl p-5 shadow-xs flex flex-col justify-between">
            <div className="space-y-1">
              <h3 className="text-sm font-bold text-zinc-900 uppercase tracking-wider flex items-center gap-1.5">
                <FileEdit size={16} className="text-primary" />
                Status Jurnal Harian ({totalJournalsCount})
              </h3>
              <p className="text-sm text-zinc-500 leading-normal">
                Status rekapitulasi verifikasi jurnal harian siswa.
              </p>
            </div>

            <div className="space-y-3.5 my-4">
              {/* Approved row */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-sm font-bold text-zinc-700">
                  <span className="flex items-center gap-1.5"><CheckCircle2 size={14} className="text-emerald-600" /> Disetujui</span>
                  <span>{approvedCount}</span>
                </div>
                <div className="w-full bg-zinc-100 rounded-full h-2 shadow-inner">
                  <div 
                    className="bg-emerald-50 h-2 rounded-full transition-all duration-300"
                    style={{ width: `${totalJournalsCount > 0 ? (approvedCount / totalJournalsCount) * 100 : 0}%` }}
                  ></div>
                </div>
              </div>

              {/* Pending / Submitted row */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-sm font-bold text-zinc-700">
                  <span className="flex items-center gap-1.5"><Clock size={14} className="text-amber-500" /> Pending Validasi</span>
                  <span>{pendingCount}</span>
                </div>
                <div className="w-full bg-zinc-100 rounded-full h-2 shadow-inner">
                  <div 
                    className="bg-amber-50 h-2 rounded-full transition-all duration-300"
                    style={{ width: `${totalJournalsCount > 0 ? (pendingCount / totalJournalsCount) * 100 : 0}%` }}
                  ></div>
                </div>
              </div>

              {/* Revision row */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-sm font-bold text-zinc-700">
                  <span className="flex items-center gap-1.5"><FileEdit size={14} className="text-zinc-600" /> Perlu Revisi</span>
                  <span>{revisionCount}</span>
                </div>
                <div className="w-full bg-zinc-100 rounded-full h-2 shadow-inner">
                  <div 
                    className="bg-zinc-600 h-2 rounded-full transition-all duration-300"
                    style={{ width: `${totalJournalsCount > 0 ? (revisionCount / totalJournalsCount) * 100 : 0}%` }}
                  ></div>
                </div>
              </div>

              {/* Rejected row */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-sm font-bold text-zinc-700">
                  <span className="flex items-center gap-1.5"><AlertCircle size={14} className="text-red-500" /> Ditolak</span>
                  <span>{rejectedCount}</span>
                </div>
                <div className="w-full bg-zinc-100 rounded-full h-2 shadow-inner">
                  <div 
                    className="bg-red-500 h-2 rounded-full transition-all duration-300"
                    style={{ width: `${totalJournalsCount > 0 ? (rejectedCount / totalJournalsCount) * 100 : 0}%` }}
                  ></div>
                </div>
              </div>
            </div>

            <div className="pt-2 border-t border-zinc-100 text-sm text-zinc-500 font-semibold leading-relaxed flex items-center justify-between">
              <span>Rasio Disetujui</span>
              <span className="font-black text-zinc-800">
                {totalJournalsCount > 0 ? Math.round((approvedCount / totalJournalsCount) * 100) : 0}%
              </span>
            </div>
          </div>

          {/* Card 3: Ranking Industri / Kuota Mitra */}
          <div className="bg-white border border-zinc-200 rounded-xl p-5 shadow-xs flex flex-col justify-between">
            <div className="space-y-1">
              <h3 className="text-sm font-bold text-zinc-900 uppercase tracking-wider flex items-center gap-1.5">
                <Award size={16} className="text-primary" />
                DUDI Teraktif & Kuota
              </h3>
              <p className="text-sm text-zinc-500 leading-normal">
                Peringkat mitra industri berdasarkan jumlah siswa teralokasi.
              </p>
            </div>

            <div className="my-3 divide-y divide-zinc-100 flex-1 flex flex-col justify-center">
              {companyRankings.map((comp: any, idx: number) => (
                <div key={comp.id} className="py-2.5 flex items-center justify-between">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className={`h-6 w-6 rounded-full flex items-center justify-center text-xs font-bold ${
                      idx === 0 ? "bg-amber-100 text-amber-700" : 
                      idx === 1 ? "bg-zinc-100 text-zinc-600" : 
                      idx === 2 ? "bg-amber-50 text-amber-900" : 
                      "bg-zinc-50 text-zinc-400"
                    }`}>
                      #{idx + 1}
                    </span>
                    <span className="text-sm font-bold text-zinc-900 truncate" title={comp.name}>
                      {comp.name}
                    </span>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-sm font-extrabold text-zinc-700">
                      {comp.activeCount} / {comp.quota}
                    </span>
                    <div className="w-16 bg-zinc-100 rounded-full h-1 mt-1 shadow-inner">
                      <div 
                        className="bg-primary h-1 rounded-full" 
                        style={{ width: `${comp.usedPercentage}%` }}
                      ></div>
                    </div>
                  </div>
                </div>
              ))}
              {companyRankings.length === 0 && (
                <div className="py-8 text-center text-sm text-zinc-400 font-semibold">
                  Belum ada perusahaan aktif
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-zinc-100">
              <Link 
                href="/dashboard/companies" 
                className="text-sm font-bold text-primary hover:underline flex items-center justify-center gap-1 cursor-pointer"
              >
                Lihat Seluruh Mitra Industri
                <ArrowRight size={14} />
              </Link>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
