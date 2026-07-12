"use client";

import React, { useState, useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import Sidebar from "@/components/layout/Sidebar";
import Header from "@/components/layout/Header";
import Toast from "@/components/ui/Toast";
import { Loader2 } from "lucide-react";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const { isAuthenticated, isLoading } = useAuth();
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
        return "Kelola Tahun Ajaran";
      case "/dashboard/rbac":
        return "Akses Kontrol (RBAC)";
      case "/dashboard/absensi":
        return "Presensi Kehadiran";
      case "/dashboard/jurnal":
        return "Jurnal Daily Report";
      case "/dashboard/penilaian":
        return "Nilai Akhir Magang";
      case "/dashboard/pengaturan":
        return "Pengaturan Sistem";
      case "/dashboard/audit-logs":
        return "Jejak Audit & Log";
      default:
        return "Portal PKL";
    }
  };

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
    <div className="flex h-screen w-screen overflow-hidden bg-zinc-50 font-sans">
      {/* Success Login Toast Notification */}
      <Toast
        isOpen={loginToastOpen}
        title="Login Berhasil"
        message="Selamat datang kembali di Portal PKL Internity."
        type="success"
        onClose={() => setLoginToastOpen(false)}
        duration={1700}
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
    </div>
  );
}
