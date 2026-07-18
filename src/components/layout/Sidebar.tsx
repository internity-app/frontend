"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { 
  LayoutDashboard, 
  Calendar, 
  CalendarDays,
  BookOpen, 
  Award, 
  Megaphone, 
  ClipboardList, 
  Settings, 
  LogOut,
  X,
  ShieldCheck,
  Users,
  Building2,
  ClipboardCheck,
  HelpCircle,
  MapPin,
  UserCheck,
  ChevronDown,
  ChevronUp,
  MessageSquare
} from "lucide-react";

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function Sidebar({ isOpen, onClose }: SidebarProps) {
  const pathname = usePathname();
  const { hasPermission, hasRole, logout } = useAuth();

  const [openMenus, setOpenMenus] = useState<Record<string, boolean>>({});

  const isSuperAdmin = hasRole("Super Admin");

  const menuItems: any[] = [
    { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  ];



  // 1. Group: Konfigurasi Master
  const masterSubItems = [];
  if (isSuperAdmin || hasPermission("academic-years:read")) {
    masterSubItems.push({ name: "Periode & Tahun Ajaran", href: "/dashboard/academic-year" });
  }
  if (isSuperAdmin || hasPermission("classes:read")) {
    masterSubItems.push({ name: "Jurusan & Kelas", href: "/dashboard/major-class" });
  }
  if (isSuperAdmin || hasPermission("assessment-templates:read")) {
    masterSubItems.push({ name: "Template Penilaian", href: "/dashboard/assessment-templates" });
  }
  if (isSuperAdmin || hasPermission("questionnaires:read")) {
    masterSubItems.push({ name: "Setup Kuesioner", href: "/dashboard/questionnaires" });
  }
  if (masterSubItems.length > 0) {
    menuItems.push({
      name: "Konfigurasi Master",
      icon: BookOpen,
      subItems: masterSubItems
    });
  }

  // 2. Group: Kelola Perusahaan & Placements
  const companySubItems = [];
  if (isSuperAdmin || hasPermission("companies:read")) {
    companySubItems.push({ name: "Kelola Perusahaan", href: "/dashboard/companies" });
  }
  if (isSuperAdmin || hasPermission("placements:read")) {
    companySubItems.push({ name: "Penempatan Siswa", href: "/dashboard/placements" });
  }
  if (companySubItems.length > 0) {
    menuItems.push({
      name: "Perusahaan & Penempatan",
      icon: Building2,
      subItems: companySubItems
    });
  }

  // 3. Group: Operasional Industri (Company users only)
  const isCompanyUser = hasRole("Admin Perusahaan") || hasRole("Pembimbing Perusahaan");
  if (isCompanyUser) {
    const opSubItems = [];
    if (hasPermission("company-profile:read")) {
      opSubItems.push({ name: "Profil Perusahaan", href: "/dashboard/company/profile" });
    }
    if (hasPermission("company-branches:read")) {
      opSubItems.push({ name: "Cabang & Geofence", href: "/dashboard/company/branches" });
    }
    if (hasPermission("work-schedules:read")) {
      opSubItems.push({ name: "Shift Kerja", href: "/dashboard/company/shifts" });
    }
    opSubItems.push({ name: "Kalender & Libur Cabang", href: "/dashboard/company/schedules" });
    if (hasPermission("company-staffs:read")) {
      opSubItems.push({ name: "Kelola Staf", href: "/dashboard/company/staffs" });
    }
    if (hasPermission("mentor-allocations:read")) {
      opSubItems.push({ name: "Alokasi Siswa", href: "/dashboard/company/allocations" });
    }
    
    // COM301 & COM302
    opSubItems.push({ name: "Penilaian Siswa", href: "/dashboard/company/assessments" });
    opSubItems.push({ name: "Sertifikat Kelulusan", href: "/dashboard/company/certificates" });

    if (opSubItems.length > 0) {
      menuItems.push({
        name: "Operasional Industri",
        icon: Calendar,
        subItems: opSubItems
      });
    }
  }

  // 4. Group: Persetujuan & Validasi (Validasi Harian)
  const validationSubItems = [];
  const isSchoolUser = hasRole("Pembimbing Sekolah") || hasRole("Wali Kelas") || hasRole("Kaprog/Kaprodi") || hasRole("Hubin") || hasRole("Kepala Sekolah");
  if (isCompanyUser || isSuperAdmin) {
    validationSubItems.push({ name: "Validasi Kehadiran", href: "/dashboard/company/validate-attendance" });
  }
  if (isCompanyUser || isSchoolUser || isSuperAdmin) {
    validationSubItems.push({ name: "Validasi Jurnal", href: "/dashboard/company/validate-journal" });
    validationSubItems.push({ name: "Persetujuan Mingguan", href: "/dashboard/company/validate-weekly" });
  }
  if (validationSubItems.length > 0) {
    menuItems.push({
      name: "Persetujuan & Validasi",
      icon: UserCheck,
      subItems: validationSubItems
    });
  }

  // 5. Group: Rekapitulasi PKL
  const canReadAttendanceReport = isSuperAdmin || hasPermission("rekap-attendances:read") || hasRole("Hubin") || hasRole("Kaprog/Kaprodi") || hasRole("Wali Kelas") || hasRole("Pembimbing Sekolah");
  const canReadJournalReport = isSuperAdmin || hasPermission("rekap-daily-reports:read") || hasRole("Hubin") || hasRole("Kaprog/Kaprodi") || hasRole("Wali Kelas") || hasRole("Pembimbing Sekolah");
  const reportSubItems = [];
  if (canReadAttendanceReport) {
    reportSubItems.push({ name: "Rekap Kehadiran", href: "/dashboard/reports/attendance" });
  }
  if (canReadJournalReport) {
    reportSubItems.push({ name: "Rekap Jurnal Harian", href: "/dashboard/reports/journal" });
  }
  if (reportSubItems.length > 0) {
    menuItems.push({
      name: "Rekapitulasi PKL",
      icon: ClipboardList,
      subItems: reportSubItems
    });
  }

  // 5.b. Group: Evaluasi & Kelulusan
  const evalSubItems = [];
  const isKaprog = hasRole("Kaprog/Kaprodi");
  const isKepsek = hasRole("Kepala Sekolah");
  const isHubin = hasRole("Hubin");
  const isGuru = hasRole("Pembimbing Sekolah") || hasRole("Guru");
  
  if (isSuperAdmin || isKaprog) {
    evalSubItems.push({ name: "Penilaian Sidang", href: "/dashboard/penilaian/sidang" });
  }
  if (isSuperAdmin || isKepsek) {
    evalSubItems.push({ name: "Validasi Sertifikat", href: "/dashboard/sertifikat" });
  }
  if (isSuperAdmin || isHubin || isKaprog || isGuru) {
    evalSubItems.push({ name: "Catatan Pembinaan", href: "/dashboard/tindak-lanjut" });
  }
  if (isSuperAdmin || isSchoolUser) {
    evalSubItems.push({ name: "Rekap Nilai Akhir", href: "/dashboard/rekap-nilai" });
  }
  if (isSuperAdmin || isKepsek) {
    evalSubItems.push({ name: "Kelulusan & Arsip", href: "/dashboard/kelulusan" });
  }

  if (evalSubItems.length > 0) {
    menuItems.push({
      name: "Evaluasi & Kelulusan",
      icon: Award,
      subItems: evalSubItems
    });
  }

  // 6. Group: Kelola Informasi (Pengumuman - CRUD)
  const isAnnouncementsManager = isSuperAdmin || hasRole("Kepala Sekolah") || hasRole("Hubin") || hasRole("Kaprog/Kaprodi");
  const infoSubItems = [];
  if (isAnnouncementsManager) {
    infoSubItems.push({ name: "Kelola Pengumuman", href: "/dashboard/announcements" });
  }
  if (infoSubItems.length > 0) {
    menuItems.push({
      name: "Kelola Informasi",
      icon: Megaphone,
      subItems: infoSubItems
    });
  }

  // 7. Group: Pengguna & Keanggotaan
  const userSubItems = [];
  if (isSuperAdmin || hasPermission("school-users:read")) {
    userSubItems.push({ name: "Pengguna Sekolah", href: "/dashboard/school-users" });
  }
  if (isSuperAdmin || hasPermission("users:read")) {
    userSubItems.push({ name: "Manajemen Pengguna", href: "/dashboard/users" });
  }
  if (userSubItems.length > 0) {
    menuItems.push({
      name: "Kelola Pengguna",
      icon: Users,
      subItems: userSubItems
    });
  }

  // 8. Group: Sistem & Keamanan
  const systemSubItems = [];
  if (isSuperAdmin || hasPermission("rbac:read")) {
    systemSubItems.push({ name: "Akses Kontrol (RBAC)", href: "/dashboard/rbac" });
  }
  if (isSuperAdmin || hasPermission("audit-logs:read")) {
    systemSubItems.push({ name: "Jejak Audit", href: "/dashboard/audit-logs" });
  }
  if (systemSubItems.length > 0) {
    menuItems.push({
      name: "Sistem & Keamanan",
      icon: ShieldCheck,
      subItems: systemSubItems
    });
  }

  useEffect(() => {
    // Automatically expand the menu group that contains the current active pathname
    const activeGroup = menuItems.find(item => item.subItems?.some((sub: any) => pathname === sub.href));
    if (activeGroup) {
      setOpenMenus(prev => ({ ...prev, [activeGroup.name]: true }));
    }
  }, [pathname]);

  const handleSidebarLogout = async () => {
    onClose();
    await logout();
  };

  return (
    <>
      {/* Mobile Sidebar Overlay */}
      {isOpen && (
        <div 
          onClick={onClose}
          className="fixed inset-0 z-40 bg-zinc-950/20 backdrop-blur-sm md:hidden"
        ></div>
      )}

      {/* Sidebar Container */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-zinc-200 bg-white transition-transform duration-300 ease-in-out md:static md:translate-x-0 ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Sidebar Header / Logo */}
        <div className="flex flex-col items-center justify-center py-2 border-b border-zinc-200 px-4 relative">
          <img src="/InternityLogoTransparant.svg" alt="Logo" className="h-24 w-auto" />
          <span className="text-2xl font-extrabold text-zinc-950 tracking-tight">Internity</span>
          {/* Mobile Close Button */}
          <button 
            onClick={onClose}
            className="absolute top-4 right-4 rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 md:hidden"
          >
            <X size={18} />
          </button>
        </div>

        {/* Sidebar Navigation Links */}
        <nav className="flex-1 space-y-1 px-4 py-4 overflow-y-auto">
          {menuItems.map((item: any) => {
            const Icon = item.icon;

            if (item.subItems) {
              const isSubOpen = !!openMenus[item.name];
              const isAnySubActive = item.subItems.some((sub: any) => pathname === sub.href);

              return (
                <div key={item.name} className="space-y-1">
                  <button
                    onClick={() => setOpenMenus(prev => ({ ...prev, [item.name]: !prev[item.name] }))}
                    className={`w-full flex items-center justify-between gap-3 rounded-lg px-4 py-2.5 text-sm font-medium transition cursor-pointer text-start ${
                      isAnySubActive
                        ? "bg-zinc-100 text-zinc-950 font-bold border border-zinc-200/50"
                        : "text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Icon size={18} />
                      <span>{item.name}</span>
                    </div>
                    {isSubOpen ? <ChevronUp size={16} className="text-zinc-500" /> : <ChevronDown size={16} className="text-zinc-500" />}
                  </button>

                  {isSubOpen && (
                    <div className="pl-4 space-y-1 transition duration-200">
                      {item.subItems.map((sub: any) => {
                        const isSubActive = pathname === sub.href;
                        return (
                          <Link
                            key={sub.name}
                            href={sub.href}
                            onClick={onClose}
                            className={`flex items-center gap-2 rounded-lg pl-6 pr-4 py-2 text-sm font-medium transition ${
                              isSubActive
                                ? "text-primary font-bold bg-zinc-50 border-l-2 border-primary"
                                : "text-zinc-500 hover:text-zinc-900 hover:bg-zinc-50/50"
                            }`}
                          >
                            {sub.name}
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            }

            const isActive = pathname === item.href;
            return (
              <Link
                key={item.name}
                href={item.href || "#"}
                onClick={onClose}
                className={`flex items-center gap-3 rounded-lg px-4 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? "bg-primary text-white shadow-sm"
                    : "text-zinc-600 hover:bg-primary-hover hover:text-text-light"
                }`}
              >
                <Icon size={18} />
                {item.name}
              </Link>
            );
          })}
        </nav>

        {/* Sidebar Footer (Settings & Logout) */}
        <div className="border-t border-zinc-200 px-4 py-2 space-y-1">
          <Link
            href="/dashboard/pengaturan"
            className={`flex items-center gap-3 rounded-lg px-4 py-2.5 text-sm font-medium transition ${
              pathname === "/dashboard/pengaturan"
                ? "bg-primary text-white"
                : "text-zinc-600 hover:bg-primary-hover hover:text-text-light"
            }`}
          >
            <Settings size={18} />
            Pengaturan
          </Link>
          <button
            onClick={handleSidebarLogout}
            className="flex w-full items-center gap-3 rounded-lg px-4 py-2.5 text-sm font-medium text-red-600 transition hover:bg-red-50 text-left"
          >
            <LogOut size={18} />
            Keluar
          </button>
        </div>
      </aside>
    </>
  );
}
