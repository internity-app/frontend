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
  MapPin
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
    menuItems.push({ name: "Mitra Perusahaan", href: "/dashboard/companies", icon: Building2 });
  }

  // Setup Pengguna Sekolah is protected by school-users:read
  const canReadSchoolUsers = isSuperAdmin || hasPermission("school-users:read");

  if (canReadSchoolUsers) {
    menuItems.push({ name: "Pengguna Sekolah", href: "/dashboard/school-users", icon: Users });
  }

  // Manajemen Pengguna (Sistem) is restricted only to Super Admin
  if (isSuperAdmin) {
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
        <div className="flex h-20 items-center justify-between border-b border-zinc-200 px-6">
          <div className="flex items-center gap-2">
            <div className="grid grid-cols-3 gap-0.5">
              <div className="h-2 w-2 rounded-sm bg-zinc-950"></div>
              <div className="h-2 w-2 rounded-sm bg-zinc-950"></div>
              <div className="h-2 w-2 rounded-sm bg-zinc-950"></div>
              <div className="h-2 w-2 rounded-sm bg-zinc-950"></div>
              <div className="h-2 w-2 rounded-sm bg-zinc-300"></div>
              <div className="h-2 w-2 rounded-sm bg-zinc-300"></div>
            </div>
            <span className="text-lg font-bold text-zinc-950 tracking-tight">Internity</span>
          </div>
          {/* Mobile Close Button */}
          <button 
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 md:hidden"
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
                    ? "bg-zinc-950 text-white shadow-sm"
                    : "text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900"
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
                ? "bg-zinc-950 text-white"
                : "text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900"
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
