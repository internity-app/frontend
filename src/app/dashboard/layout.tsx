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
  const { isAuthenticated, isLoading, hasPermission } = useAuth();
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
    if (pathname === "/dashboard") return "Dashboard Ringkasan";
    if (pathname.startsWith("/dashboard/academic-year")) return "Periode & Tahun Ajaran";
    if (pathname.startsWith("/dashboard/rbac")) return "Akses Kontrol (RBAC)";
    if (pathname.startsWith("/dashboard/absensi")) return "Presensi Kehadiran";
    if (pathname.startsWith("/dashboard/jurnal")) return "Jurnal Daily Report";
    if (pathname === "/dashboard/pengaturan") return "Pengaturan";
    if (pathname.startsWith("/dashboard/audit-logs")) return "Jejak Audit";
    if (pathname.startsWith("/dashboard/chats")) return "Konsultasi Chat";
    if (pathname.startsWith("/dashboard/company/certificates")) return "Sertifikat Kelulusan";
    if (pathname.startsWith("/dashboard/kelulusan")) return "Kelulusan & Arsip";
    if (pathname.startsWith("/dashboard/rekap-nilai")) return "Rekap Nilai Akhir";
    if (pathname.startsWith("/dashboard/sertifikat")) return "Validasi Sertifikat";
    if (pathname.startsWith("/dashboard/major-class")) return "Jurusan & Kelas";
    if (pathname.startsWith("/dashboard/companies")) return "Kelola Perusahaan";
    if (pathname.startsWith("/dashboard/placements")) return "Penempatan Siswa";
    if (pathname.startsWith("/dashboard/announcements")) return "Kelola Pengumuman";
    if (pathname.startsWith("/dashboard/company/branches")) return "Cabang Perusahaan";
    if (pathname.startsWith("/dashboard/company/shifts")) return "Shift Kerja";
    if (pathname.startsWith("/dashboard/company/staffs")) return "Kelola Staf";
    if (pathname.startsWith("/dashboard/company/allocations")) return "Alokasi Siswa";
    if (pathname.startsWith("/dashboard/school-assessment-templates")) return "Template Penilaian Sidang";
    if (pathname.startsWith("/dashboard/company/assessment-templates")) return "Template Penilaian Industri";
    if (pathname.startsWith("/dashboard/company/assessments")) return "Penilaian Siswa PKL";
    if (pathname.startsWith("/dashboard/penilaian/sidang")) return "Penilaian Sidang PKL";
    if (pathname.startsWith("/dashboard/company/schedules")) return "Kalender & Libur Cabang";
    if (pathname.startsWith("/dashboard/company/profile")) return "Profil Perusahaan";
    if (pathname.startsWith("/dashboard/company/validate-attendance")) return "Validasi Presensi & Lembur";
    if (pathname.startsWith("/dashboard/company/validate-journal")) return "Validasi Jurnal Harian";
    if (pathname.startsWith("/dashboard/company/validate-weekly")) return "Persetujuan Jurnal Mingguan";
    if (pathname.startsWith("/dashboard/feedbacks")) return "Feedback Evaluasi";
    if (pathname.startsWith("/dashboard/follow-ups")) return "Catatan Pembinaan";
    if (pathname.startsWith("/dashboard/company/questionnaires")) return "Kuesioner Perusahaan";
    if (pathname.startsWith("/dashboard/reports/attendance")) return "Rekap Kehadiran Siswa";
    if (pathname.startsWith("/dashboard/reports/journal")) return "Rekap Laporan Jurnal Harian";
    if (pathname.startsWith("/dashboard/pengaturan")) return "Pengaturan";
    return "Portal PKL";
  };

  const canAccessChat = hasPermission("chat-messenger:read") || hasPermission("chats:read");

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
