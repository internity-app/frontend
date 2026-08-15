"use client";

import React, { useState, useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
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
        (async () => {
          setLoginToastOpen(true);
        })();
        sessionStorage.removeItem("show_login_toast");
      }
    }
  }, []);

  const canAccessChat = hasPermission("chat-messenger:read");

  const isChatPage = pathname === "/dashboard/chats";
  const showChatWidget = !isChatPage && canAccessChat;

  // Show fullscreen loading while validating auth session
  if (isLoading) {
    return (
      <div className="flex h-screen w-screen flex-col items-center justify-center bg-bg font-sans gap-2 text-text-muted">
        <Loader2 className="animate-spin text-navy" size={24} />
        <span className="text-xs">Memvalidasi sesi masuk...</span>
      </div>
    );
  }

  // Prevent flash of layout if not authenticated
  if (!isAuthenticated) {
    return null;
  }

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-bg font-sans relative">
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
        />

        {/* Scrollable Page Body */}
        <main className="flex-1 overflow-y-auto p-6 md:p-10 lg:p-12">
          <div className="mx-auto w-full max-w-full">
            {children}
          </div>
        </main>
      </div>

      {/* Floating Chat Widget Bubble */}
      {showChatWidget && (
        <Link
          href="/dashboard/chats"
          className="fixed bottom-6 right-6 z-40 flex items-center gap-2 rounded-full border border-border bg-white p-4 text-text-muted shadow-xl hover:bg-navy hover:text-white hover:border-navy hover:scale-105 active:scale-95 transition-all duration-300 group cursor-pointer"
          title="Buka Konsultasi Chat"
        >
          <MessageSquare size={18} className="text-text-muted group-hover:text-white transition duration-200" />
        </Link>
      )}
    </div>
  );
}
