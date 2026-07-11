"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { Menu, User, ChevronDown, Settings, LogOut, ChevronRight } from "lucide-react";

interface HeaderProps {
  onMenuToggle: () => void;
  title: string;
}

export default function Header({ onMenuToggle, title }: HeaderProps) {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const { user, logout } = useAuth();

  const handleLogout = async () => {
    setDropdownOpen(false);
    await logout();
  };

  // Get active role name
  const roleName = user?.roles && user.roles.length > 0 ? user.roles[0].name : "Peran Pengguna";

  // Parse title into breadcrumbs if it contains " > "
  const titleParts = title.split(" > ");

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
          <div className="flex items-center gap-1.5 text-sm select-none">
            <Link 
              href="/dashboard/rbac"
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
          <h2 className="text-base font-bold text-zinc-950 tracking-tight">
            {title}
          </h2>
        )}
      </div>

      {/* User Profile Area (Z-30 stays below mobile overlay z-40) */}
      <div className="relative ml-auto flex items-center pl-6">
        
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
          <div className="flex h-8 w-8 items-center justify-center rounded-full border border-zinc-200 bg-zinc-100 text-zinc-600">
            <User size={16} />
          </div>
          
          {/* User Details (Desktop only) */}
          <div className="hidden text-left md:block">
            <p className="text-xs font-bold text-zinc-900 leading-tight">
              {user?.full_name || "Pengguna"}
            </p>
            <p className="text-[10px] text-zinc-500 mt-0.5">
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
          className={`absolute right-0 top-full mt-1.5 w-52 origin-top-right rounded-lg border border-zinc-200 bg-white p-1.5 shadow-xl transition-all duration-200 ease-out ${
            dropdownOpen 
              ? "opacity-100 scale-100 translate-y-0 pointer-events-auto z-30" 
              : "opacity-0 scale-95 -translate-y-2 pointer-events-none -z-10"
          }`}
        >
          {/* Header info (Mobile view helper) */}
          <div className="px-3 py-2 border-b border-zinc-100 md:hidden">
            <p className="text-xs font-bold text-zinc-900 leading-tight">
              {user?.full_name || "Pengguna"}
            </p>
            <p className="text-[10px] text-zinc-500 mt-0.5">
              {roleName}
            </p>
          </div>

          {/* Menu Links */}
          <div className="space-y-0.5">
            <Link
              href="/dashboard/pengaturan"
              onClick={() => setDropdownOpen(false)}
              className="flex items-center gap-2.5 rounded-md px-3 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50 hover:text-zinc-950 transition"
            >
              <Settings size={14} className="text-zinc-500" />
              Pengaturan Profil
            </Link>
            
            <div className="h-[1px] bg-zinc-100 my-1"></div>

            <button
              onClick={handleLogout}
              className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 transition text-left"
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
