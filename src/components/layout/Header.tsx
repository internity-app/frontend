"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { Menu, User, ChevronDown, Settings, LogOut, ChevronRight, Megaphone, MessageSquare } from "lucide-react";

interface HeaderProps {
  onMenuToggle: () => void;
  title: string;
}

export default function Header({ onMenuToggle, title }: HeaderProps) {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const { user, logout, hasPermission, hasRole } = useAuth();

  const handleLogout = async () => {
    setDropdownOpen(false);
    await logout();
  };

  // Get active role name
  const roleName = user?.roles && user.roles.length > 0 ? user.roles[0].name : "Peran Pengguna";

  // Check announcements read permission
  const canReadAnnouncements = hasRole("Super Admin") || hasPermission("announcements:read");

  // Parse title into breadcrumbs if it contains " > "
  const titleParts = title.split(" > ");

  const getBreadcrumbLink = (part: string) => {
    const text = part.toLowerCase();
    if (text.includes("pengguna") || text.includes("user")) {
      return "/dashboard/users";
    }
    if (text.includes("akses kontrol") || text.includes("rbac") || text.includes("peran")) {
      return "/dashboard/rbac";
    }
    if (text.includes("jejak audit") || text.includes("log")) {
      return "/dashboard/audit-logs";
    }
    if (text.includes("tahun ajaran") || text.includes("academic") || text.includes("periode")) {
      return "/dashboard/academic-year";
    }
    if (text.includes("pengumuman") || text.includes("announcement")) {
      return "/dashboard/announcements";
    }
    if (text.includes("template penilaian") || text.includes("assessment-template")) {
      return "/dashboard/assessment-templates";
    }
    if (text.includes("cabang") || text.includes("geofence") || text.includes("branch")) {
      return "/dashboard/company/branches";
    }
    if (text.includes("shift") || text.includes("work-schedule")) {
      return "/dashboard/company/shifts";
    }
    if (text.includes("staf") || text.includes("staff")) {
      return "/dashboard/company/staffs";
    }
    if (text.includes("alokasi") || text.includes("allocation")) {
      return "/dashboard/company/allocations";
    }
    if (text.includes("perusahaan") || text.includes("mitra") || text.includes("company")) {
      return "/dashboard/companies";
    }
    if (text.includes("penempatan") || text.includes("placement")) {
      return "/dashboard/placements";
    }
    if (text.includes("setup kuesioner") || text.includes("kuesioner") || text.includes("questionnaire")) {
      return "/dashboard/questionnaires";
    }
    if (text.includes("jurusan") || text.includes("kelas") || text.includes("major")) {
      return "/dashboard/major-class";
    }
    return "/dashboard";
  };

  const canAccessChat = 
    hasRole("Super Admin") ||
    hasRole("Siswa") ||
    hasRole("Pembimbing Sekolah") ||
    hasRole("Guru") ||
    hasRole("Pembimbing Perusahaan") ||
    hasRole("Mitra Perusahaan") ||
    hasRole("Admin Pembimbing Perusahaan") ||
    hasRole("Admin Perusahaan");

  return (
    <header className="relative flex h-20 items-center justify-between border-b border-zinc-200 bg-white px-6">
      {/* Mobile Toggle & Page Title (styled as breadcrumbs) */}
      <div className="flex items-center gap-4">
        <button
          onClick={onMenuToggle}
          className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 md:hidden"
        >
          <Menu size={20} />
        </button>

        {titleParts.length > 1 ? (
          <div className="flex items-center gap-1.5 text-[10px] md:text-base select-none">
            <Link 
              href={getBreadcrumbLink(titleParts[0])}
              className="font-medium text-zinc-400 hover:text-zinc-600 transition"
            >
              {titleParts[0]}
            </Link>
            <ChevronRight size={21} className="text-zinc-600" />
            <span className="font-bold text-zinc-950">
              {titleParts[1]}
            </span>
          </div>
        ) : (
          <h2 className="text-base md:text-xl font-bold text-zinc-950 tracking-tight">
            {title}
          </h2>
        )}
      </div>

      <div className="relative ml-auto flex items-center pl-6 gap-4">
        {/* Halaman Chat / Konsultasi Link in Header */}
        {canAccessChat && (
          <Link
            href="/dashboard/chats"
            className="group relative flex items-center gap-2 rounded-full border border-zinc-200 bg-zinc-50 px-3.5 py-1.5 text-sm font-bold text-zinc-700 hover:bg-zinc-950 hover:text-white hover:border-zinc-950 transition-all duration-300 shadow-xs"
            title="Buka Konsultasi Chat"
          >
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary-hover/50 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-primary"></span>
            </span>
            <MessageSquare size={16} className="text-zinc-500 group-hover:text-white transition duration-205" />
            <span className="hidden md:inline select-none">Konsultasi Chat</span>
          </Link>
        )}

        {/* Creative Announcements & Vacancies Link in Header */}
        {canReadAnnouncements && (
          <Link
            href="/dashboard/announcements/view"
            className="group relative flex items-center gap-2 rounded-full border border-zinc-200 bg-zinc-50 px-3.5 py-1.5 text-sm font-bold text-zinc-700 hover:bg-zinc-950 hover:text-white hover:border-zinc-950 transition-all duration-300 shadow-xs"
            title="Lihat Pengumuman & Lowongan PKL"
          >
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
            </span>
            <Megaphone size={16} className="text-zinc-500 group-hover:text-white transition duration-200" />
            <span className="hidden md:inline select-none">Pengumuman & Lowongan</span>
          </Link>
        )}
        
        {dropdownOpen && (
          <div 
            onClick={() => setDropdownOpen(false)} 
            className="fixed inset-0 z-30 bg-transparent cursor-default"
          ></div>
        )}

        <button 
          onClick={() => setDropdownOpen(!dropdownOpen)}
          className="relative z-30 flex items-center gap-3 rounded-lg p-2 hover:bg-zinc-50 transition border border-transparent hover:border-zinc-200/50"
        >
          {/* Avatar Icon */}
          <div className="flex h-10 w-10 items-center justify-center rounded-full border border-zinc-200 bg-zinc-100 text-zinc-600">
            <User size={24} />
          </div>
          
          {/* User Details (Desktop only) */}
          <div className="hidden text-left md:block">
            <p className="text-sm font-bold text-zinc-900 leading-tight">
              {user?.full_name || "Pengguna"}
            </p>
            <p className="text-[12px] text-zinc-500 mt-0.5">
              {roleName}
            </p>
          </div>
          <ChevronDown 
            size={14} 
            className={`text-zinc-500 hidden md:block transition-transform duration-200 ${
              dropdownOpen ? "rotate-180" : "rotate-0"
            }`} 
          />
        </button>

        {/* Dropdown Menu Overlay */}
        <div 
          className={`absolute right-0 md:right-10 top-full mt-1.5 w-52 origin-top-right rounded-lg border border-zinc-200 bg-white p-1.5 shadow-xl transition-all duration-200 ease-out ${
            dropdownOpen 
              ? "opacity-100 scale-100 translate-y-0 pointer-events-auto z-30" 
              : "opacity-0 scale-95 -translate-y-2 pointer-events-none -z-10"
          }`}
        >
          {/* Header info (Mobile view helper) */}
          <div className="px-3 py-2 border-b border-zinc-100 md:hidden">
            <p className="text-sm font-bold text-zinc-900 leading-tight">
              {user?.full_name || "Pengguna"}
            </p>
            <p className="text-xs text-zinc-500 mt-0.5">
              {roleName}
            </p>
          </div>

          <div className="space-y-0.5">
            <Link
              href="/dashboard/pengaturan"
              onClick={() => setDropdownOpen(false)}
              className="flex items-center gap-2.5 rounded-md px-3 py-2 text-xs md:text-base font-medium text-zinc-700 hover:bg-zinc-50 hover:text-zinc-950 transition"
            >
              <Settings size={14} className="text-zinc-500" />
              Pengaturan Profil
            </Link>
            
            <div className="h-px bg-zinc-100 my-1"></div>

            <button
              onClick={handleLogout}
              className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-xs md:text-base font-semibold text-red-600 hover:bg-red-50 transition text-left"
            >
              <LogOut size={14} />
              Keluar
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
