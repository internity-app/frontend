"use client";

import React from "react";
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
  UserCheck
} from "lucide-react";

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function Sidebar({ isOpen, onClose }: SidebarProps) {
  const pathname = usePathname();
  const { hasPermission, hasRole, logout } = useAuth();

  const menuItems = [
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
    if (hasPermission("company-staffs:read")) {
      menuItems.push({ name: "Kelola Staf", href: "/dashboard/company/staffs", icon: Users });
    }
    if (hasPermission("mentor-allocations:read")) {
      menuItems.push({ name: "Alokasi Siswa", href: "/dashboard/company/allocations", icon: UserCheck });
    }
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
        <div className="flex flex-col items-center justify-center pt-3 pb-3 border-b border-zinc-200 px-6 relative">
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
        <nav className="flex-1 space-y-1 px-4 py-6 overflow-y-auto">
          {menuItems.map((item) => {
            const isActive = pathname === item.href;
            const Icon = item.icon;

            return (
              <Link
                key={item.name}
                href={item.href}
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
        <div className="border-t border-zinc-200 p-4 space-y-1">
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
