"use client";

import React, { useState, useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "@/stores/useAuthStore";
import Sidebar from "@/components/layout/Sidebar";
import Header from "@/components/layout/Header";
import { useRegisterDeviceTokenMutation } from "@/hooks/mutations/global/notificationMutations";
import { listenToForegroundMessages } from "@/lib/firebase";
import { toast } from "@/lib/toast";
import { queryKeys } from "@/constants/queryKeys";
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
  const queryClient = useQueryClient();
  const { isAuthenticated, isLoading, hasPermission } = useAuthStore();
  const registerDeviceTokenMutation = useRegisterDeviceTokenMutation();

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push("/login");
    }
  }, [isLoading, isAuthenticated, router]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const loginMsg = sessionStorage.getItem("login_message");
      if (loginMsg) {
        window.dispatchEvent(
          new CustomEvent("api-toast", {
            detail: {
              title: "Berhasil Masuk",
              message: loginMsg,
              type: "success",
              id: Math.random().toString(),
            },
          })
        );
        sessionStorage.removeItem("login_message");
      }
    }
  }, []);

  // Safe one-time FCM token sync per tab session
  useEffect(() => {
    if (!isAuthenticated || typeof window === "undefined") return;
    const sessionSynced = sessionStorage.getItem("fcm_token_synced_session");
    if (sessionSynced) return;

    if ("Notification" in window && Notification.permission === "granted") {
      const syncToken = async () => {
        let token = localStorage.getItem("fcm_token");
        if (!token) {
          const { requestNotificationPermissionAndGetToken } = await import("@/lib/firebase");
          token = await requestNotificationPermissionAndGetToken();
        }
        if (token) {
          sessionStorage.setItem("fcm_token_synced_session", "true");
          registerDeviceTokenMutation.mutate({ fcm_token: token, device_type: "Web" });
        }
      };
      syncToken();
    }
  }, [isAuthenticated, registerDeviceTokenMutation]);

  // Foreground FCM notification listener
  useEffect(() => {
    if (!isAuthenticated) return;

    let cleanupFn: (() => void) | null = null;
    let isCancelled = false;

    listenToForegroundMessages((payload) => {
      const title =
        payload.notification?.title ||
        (payload.data?.title as string) ||
        "Notifikasi Baru";
      const message =
        payload.notification?.body ||
        (payload.data?.body as string) ||
        "Anda memiliki notifikasi baru.";

      toast.info(message, title);

      queryClient.invalidateQueries({ queryKey: queryKeys.notifications() });
      queryClient.invalidateQueries({ queryKey: queryKeys.notificationUnreadCount() });
    }).then((unsubscribe) => {
      if (isCancelled) {
        if (unsubscribe) unsubscribe();
      } else {
        cleanupFn = unsubscribe;
      }
    });

    return () => {
      isCancelled = true;
      if (cleanupFn) cleanupFn();
    };
  }, [isAuthenticated, queryClient]);

  const canAccessChat = hasPermission("chat-messenger:read");

  const isChatPage = pathname === "/dashboard/general/chats";
  const showChatWidget = !isChatPage && canAccessChat;

  if (isLoading) {
    return (
      <div className="flex h-screen w-screen flex-col items-center justify-center bg-slate-50 font-sans gap-2 text-slate-500">
        <Loader2 className="animate-spin text-navy-internity" size={24} />
        <span className="text-xs">Memvalidasi sesi masuk...</span>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-slate-50 font-sans relative">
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
