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
  ChevronUp
} from "lucide-react";

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function Sidebar({ isOpen, onClose }: SidebarProps) {
  const pathname = usePathname();
  const { hasPermission, hasRole, logout } = useAuth();

  const [openMenus, setOpenMenus] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const hasActiveAttendance = pathname === "/dashboard/reports/attendance";
    const hasActiveJournal = pathname === "/dashboard/reports/journal";
    if (hasActiveAttendance || hasActiveJournal) {
      setOpenMenus(prev => ({ ...prev, "Rekapitulasi PKL": true }));
    }
  }, [pathname]);

  const menuItems: any[] = [
    { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  ];

  const isSuperAdmin = hasRole("Super Admin");
  const canReadAcademicYears = isSuperAdmin || hasPermission("academic-years:read");

  if (canReadAcademicYears) {
    menuItems.push({ name: "Periode & Tahun Ajaran", href: "/dashboard/academic-year", icon: CalendarDays });
  }

  const canReadClasses = isSuperAdmin || hasPermission("classes:read");

  if (canReadClasses) {
    menuItems.push({ name: "Jurusan & Kelas", href: "/dashboard/major-class", icon: BookOpen });
  }

  const canReadTemplates = isSuperAdmin || hasPermission("assessment-templates:read");

  if (canReadTemplates) {
    menuItems.push({ name: "Template Penilaian", href: "/dashboard/assessment-templates", icon: ClipboardCheck });
  }

  const canReadQuestionnaires = isSuperAdmin || hasPermission("questionnaires:read");

  if (canReadQuestionnaires) {
    menuItems.push({ name: "Setup Kuesioner", href: "/dashboard/questionnaires", icon: HelpCircle });
  }

  const canReadPlacements = isSuperAdmin || hasPermission("placements:read");

  if (canReadPlacements) {
    menuItems.push({ name: "Penempatan Siswa", href: "/dashboard/placements", icon: MapPin });
  }

  const canReadCompanies = isSuperAdmin || hasPermission("companies:read");

  if (canReadCompanies) {
    menuItems.push({ name: "Kelola Perusahaan", href: "/dashboard/companies", icon: Building2 });
  }

  const canReadAnnouncements = isSuperAdmin || hasPermission("announcements:read") || hasRole("Hubin") || hasRole("Kaprog/Kaprodi");

  if (canReadAnnouncements) {
    menuItems.push({ name: "Pengumuman & Lowongan", href: "/dashboard/announcements", icon: Megaphone });
  }

  // Company Admin Navigation Links - Visible only to Company roles
  const isCompanyUser = hasRole("Admin Perusahaan") || hasRole("Pembimbing Perusahaan");
  if (isCompanyUser) {
    if (hasPermission("company-profile:read")) {
      menuItems.push({ name: "Profil Perusahaan", href: "/dashboard/company/profile", icon: Building2 });
    }
    if (hasPermission("company-branches:read")) {
      menuItems.push({ name: "Cabang & Geofence", href: "/dashboard/company/branches", icon: MapPin });
    }
    if (hasPermission("work-schedules:read")) {
      menuItems.push({ name: "Shift Kerja", href: "/dashboard/company/shifts", icon: Calendar });
    }
    menuItems.push({ name: "Kalender & Libur Cabang", href: "/dashboard/company/schedules", icon: CalendarDays });
    if (hasPermission("company-staffs:read")) {
      menuItems.push({ name: "Kelola Staf", href: "/dashboard/company/staffs", icon: Users });
    }
    if (hasPermission("mentor-allocations:read")) {
      menuItems.push({ name: "Alokasi Siswa", href: "/dashboard/company/allocations", icon: UserCheck });
    }
  }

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

  // Setup Pengguna Sekolah is protected by school-users:read
  const canReadSchoolUsers = isSuperAdmin || hasPermission("school-users:read");

  if (canReadSchoolUsers) {
    menuItems.push({ name: "Pengguna Sekolah", href: "/dashboard/school-users", icon: Users });
  }

  // Manajemen Pengguna (Sistem) is protected by users:read
  const canReadUsers = isSuperAdmin || hasPermission("users:read");

  if (canReadUsers) {
    menuItems.push({ name: "Manajemen Pengguna", href: "/dashboard/users", icon: ShieldCheck });
  }

  // Inject Akses Kontrol (RBAC) dynamic link
  if (isSuperAdmin || hasPermission("rbac:read")) {
    menuItems.push({ name: "Akses Kontrol (RBAC)", href: "/dashboard/rbac", icon: ShieldCheck });
  }

  const canReadAuditLogs = isSuperAdmin || hasPermission("audit-logs:read");

  if (canReadAuditLogs) {
    menuItems.push({ name: "Jejak Audit", href: "/dashboard/audit-logs", icon: ClipboardList });
  }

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
                    className={`w-full flex items-center justify-between gap-3 rounded-lg px-4 py-2.5 text-sm font-medium transition cursor-pointer ${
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
