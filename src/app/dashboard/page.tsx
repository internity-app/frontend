"use client";

import React from "react";
import { useAuth } from "@/context/AuthContext";
import { Calendar, Users, Building, ArrowRight, ShieldCheck, UserCheck } from "lucide-react";
import StatCard from "@/components/ui/StatCard";
import Link from "next/link";

// Import Query Hooks
import { useAllAcademicYearsQuery, useAllInternshipPeriodsQuery } from "@/hooks/queries/useAcademicQueries";
import { useAllStudentsQuery, usePlacementsQuery, useAllCompaniesQuery } from "@/hooks/queries/usePlacementQueries";
import { useSupervisorsQuery, useAllMajorsQuery, useAllClassesQuery } from "@/hooks/queries/useClassQueries";

export default function DashboardPage() {
  const { user, hasRole, isLoading: authLoading } = useAuth();

  // Queries
  const { data: allYears = [], isLoading: isYearsLoading } = useAllAcademicYearsQuery(!authLoading);
  const { data: allPeriods = [], isLoading: isPeriodsLoading } = useAllInternshipPeriodsQuery(!authLoading);
  const { data: allStudents = [], isLoading: isStudentsLoading } = useAllStudentsQuery(!authLoading);
  const { data: allCompanies = [], isLoading: isCompaniesLoading } = useAllCompaniesQuery(!authLoading);
  
  const { data: placementsResult, isLoading: isPlacementsLoading } = usePlacementsQuery(
    1,
    1000,
    "",
    "",
    "",
    "",
    "",
    !authLoading
  );
  const allPlacements = placementsResult?.data || [];

  const { data: allSupervisors = [] } = useSupervisorsQuery(!authLoading);
  const { data: allMajors = [] } = useAllMajorsQuery(!authLoading);
  const { data: allClassesResult } = useAllClassesQuery(!authLoading);
  const allClasses = allClassesResult?.data || allClassesResult || [];

  const isLoadingStats = authLoading || isYearsLoading || isPeriodsLoading || isStudentsLoading || isCompaniesLoading || isPlacementsLoading;

  if (isLoadingStats) {
    return (
      <div className="flex h-[50vh] flex-col items-center justify-center space-y-3">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-secondary border-t-transparent"></div>
        <span className="text-sm font-bold text-zinc-500">Memuat ringkasan data...</span>
      </div>
    );
  }

  const primaryRole = user?.roles && user.roles.length > 0
    ? (typeof user.roles[0] === "string" ? user.roles[0] : (user.roles[0] as any).name)
    : "Peran Pengguna";

  // Active Year & Period Names
  const activeYearName = allYears.find((y: any) => y.is_active)?.name || "-";
  const activePeriodName = allPeriods.find((p: any) => p.is_active)?.name || "-";
  const academicPeriodText = activeYearName !== "-" || activePeriodName !== "-" 
    ? `${activeYearName} - ${activePeriodName}` 
    : "Tidak ada";

  // Role matching
  const isSuperAdmin = hasRole("Super Admin");
  const isHubin = hasRole("Hubin");
  const isKepalaSekolah = hasRole("Kepala Sekolah");
  const isKaprog = hasRole("Kaprog/Kaprodi");
  const isWaliKelas = hasRole("Wali Kelas");
  const isPembimbing = hasRole("Pembimbing Sekolah");

  // Default values
  let scopeNote = "";
  let filteredStudents = allStudents;
  let filteredPlacements = allPlacements;

  if (isSuperAdmin || isHubin || isKepalaSekolah) {
    scopeNote = "Seluruh Sekolah";
    filteredStudents = allStudents;
    filteredPlacements = allPlacements;
  } else if (isKaprog) {
    const managedMajor = allMajors.find((m: any) => m.name === user?.profile?.major_name);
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

  // Active students: status === "Active"
  const activeStudentsCount = filteredStudents.filter((s: any) => s.status === "Active").length;
  // Placements with status === "Active"
  const activePlacementsCount = filteredPlacements.filter((p: any) => p.status === "Active").length;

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
        {/* Background decorative glows */}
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
    </div>
  );
}

