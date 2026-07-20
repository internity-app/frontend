"use client";

import React, { useState, useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import Sidebar from "@/components/layout/Sidebar";
import Header from "@/components/layout/Header";
import Toast from "@/components/ui/Toast";
import { Loader2, MessageSquare } from "lucide-react";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const { isAuthenticated, isLoading, hasRole, hasPermission } = useAuth();
  const { headerTitle } = useLayout();

  // Success Login Toast state
  const [loginToastOpen, setLoginToastOpen] = useState(false);

  // Authentication Route Gating
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push("/login");
    }
  }, [isLoading, isAuthenticated, router]);

  // Check for success login toast on mount
  useEffect(() => {
    if (typeof window !== "undefined") {
      const showLogin = sessionStorage.getItem("show_login_toast");
      if (showLogin === "true") {
        setLoginToastOpen(true);
        sessionStorage.removeItem("show_login_toast");
      }
    }
  }, []);

  const getPageTitle = () => {
    switch (pathname) {
      case "/dashboard":
        return "Dashboard Ringkasan";
      case "/dashboard/academic-year":
        return "Periode & Tahun Ajaran";
      case "/dashboard/rbac":
        return "Akses Kontrol (RBAC)";
      case "/dashboard/absensi":
        return "Presensi Kehadiran";
      case "/dashboard/jurnal":
        return "Jurnal Daily Report";
      case "/dashboard/penilaian":
        return "Nilai Akhir Magang";
      case "/dashboard/pengaturan":
        return "Pengaturan";
      case "/dashboard/audit-logs":
        return "Jejak Audit";
      case "/dashboard/chats":
        return "Konsultasi Chat";
      case "/dashboard/company/assessments":
        return "Penilaian Siswa";
      case "/dashboard/company/certificates":
        return "Sertifikat Kelulusan";
      case "/dashboard/kelulusan":
        return "Kelulusan & Arsip";
      case "/dashboard/penilaian/sidang":
        return "Penilaian Sidang";
      case "/dashboard/rekap-nilai":
        return "Rekap Nilai Akhir";
      case "/dashboard/sertifikat":
        return "Validasi Sertifikat";
      case "/dashboard/tindak-lanjut":
        return "Catatan Pembinaan";
      case "/dashboard/major-class":
        return "Jurusan & Kelas";
      case "/dashboard/companies":
        return "Kelola Perusahaan";
      case "/dashboard/placements":
        return "Penempatan Siswa";
      case "/dashboard/questionnaires":
        return "Setup Kuesioner";
      case "/dashboard/announcements":
        return "Kelola Pengumuman";
      case "/dashboard/assessment-templates":
        return "Template Penilaian";
      case "/dashboard/company/branches":
        return "Cabang Perusahaan";
      case "/dashboard/company/shifts":
        return "Shift Kerja";
      case "/dashboard/company/staffs":
        return "Kelola Staf";
      case "/dashboard/company/allocations":
        return "Alokasi Siswa";
      default:
        return "Portal PKL";
    }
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

  const isChatPage = pathname === "/dashboard/chats";
  const showChatWidget = !isChatPage && canAccessChat;

  // Show fullscreen loading while validating auth session
  if (isLoading) {
    return (
      <div className="flex h-screen w-screen flex-col items-center justify-center bg-zinc-50 font-sans gap-2 text-zinc-500">
        <Loader2 className="animate-spin text-zinc-950" size={24} />
        <span className="text-xs">Memvalidasi sesi masuk...</span>
      </div>
    );
  }

  // Prevent flash of layout if not authenticated
  if (!isAuthenticated) {
    return null;
  }

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-zinc-50 font-sans relative">
      {/* Success Login Toast Notification */}
      <Toast
        isOpen={loginToastOpen}
        title="Login Berhasil"
        message="Selamat datang kembali di Portal PKL Internity."
        type="success"
        onClose={() => setLoginToastOpen(false)}
        duration={2000}
      />

      {/* Sidebar Panel */}
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      {/* Main Panel Content */}
      <div className="flex flex-1 flex-col overflow-hidden">
        {/* Top Navbar */}
        <Header 
          onMenuToggle={() => setSidebarOpen(!sidebarOpen)} 
          title={headerTitle || getPageTitle()} 
        />

        {/* Scrollable Page Body */}
        <main className="flex-1 overflow-y-auto p-6 md:p-8">
          {children}
        </main>
      </div>

      {/* Floating Chat Widget Bubble */}
      {showChatWidget && (
        <Link
          href="/dashboard/chats"
          className="fixed bottom-6 right-6 z-40 flex items-center gap-2 rounded-full border border-zinc-200 bg-white p-4 text-zinc-700 shadow-xl hover:bg-zinc-950 hover:text-white hover:border-zinc-950 hover:scale-105 active:scale-95 transition-all duration-300 group cursor-pointer"
          title="Buka Konsultasi Chat"
        >
          <MessageSquare size={18} className="text-zinc-500 group-hover:text-white transition duration-200" />
        </Link>
      )}
    </div>
  );
}
