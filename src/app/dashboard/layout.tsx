"use client";

import React, { useState, useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { useAuthStore } from "@/stores/useAuthStore";
import Sidebar from "@/components/layout/Sidebar";
import Header from "@/components/layout/Header";
import { Loader2 } from "lucide-react";

const DraggableFloatingChat = dynamic(() => import("@/components/ui/DraggableFloatingChat"), { ssr: false });

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const { isAuthenticated, isLoading, hasPermission } = useAuthStore();

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push("/login");
    }
  }, [isLoading, isAuthenticated, router]);

  const canAccessChat = hasPermission("chat-messenger:read");

  const isChatPage = pathname === "/dashboard/general/chats";
  const showChatWidget = !isChatPage && canAccessChat;

  if (isLoading) {
    return (
      <div className="flex h-screen w-screen flex-col items-center justify-center bg-bg font-sans gap-2 text-text-muted">
        <Loader2 className="animate-spin text-navy" size={24} />
        <span className="text-xs">Memvalidasi sesi masuk...</span>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-bg font-sans relative">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="flex flex-1 flex-col overflow-hidden">
        <Header 
          onMenuToggle={() => setSidebarOpen(!sidebarOpen)} 
        />

        <main className="flex-1 overflow-y-auto p-6 md:p-10 lg:p-12">
          <div className="mx-auto w-full max-w-full">
            {children}
          </div>
        </main>
      </div>

      {showChatWidget && <DraggableFloatingChat />}
    </div>
  );
}
