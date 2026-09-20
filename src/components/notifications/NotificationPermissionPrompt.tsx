"use client";

import React, { useState, useEffect } from "react";
import { Bell, X, Loader2 } from "lucide-react";
import { requestNotificationPermissionAndGetToken, isNotificationSupported } from "@/lib/firebase";
import { useRegisterDeviceTokenMutation } from "@/hooks/mutations/global/notificationMutations";
import { toast } from "@/lib/toast";

export default function NotificationPermissionPrompt() {
  const [visible, setVisible] = useState(false);
  const [isRequesting, setIsRequesting] = useState(false);
  const registerDeviceTokenMutation = useRegisterDeviceTokenMutation();

  useEffect(() => {
    let isMounted = true;

    async function checkPermission() {
      if (typeof window === "undefined") return;

      const supported = await isNotificationSupported();
      if (!supported || !isMounted) return;

      if (Notification.permission === "default") {
        const isDismissed = localStorage.getItem("dismissed_fcm_prompt") === "true";
        if (!isDismissed && isMounted) {
          setVisible(true);
        }
      }
    }

    checkPermission();

    return () => {
      isMounted = false;
    };
  }, []);
  
  const handleEnable = async () => {
    if (isRequesting) return;

    try {
      setIsRequesting(true);
      const token = await requestNotificationPermissionAndGetToken();

      if (token) {
        try {
          await registerDeviceTokenMutation.mutateAsync({ fcm_token: token, device_type: "Web" });
          localStorage.setItem("last_synced_fcm_token", token);
          toast.success("Notifikasi web berhasil diaktifkan.", "Notifikasi Aktif");
        } catch {
          toast.warning("Notifikasi diizinkan, tetapi gagal sinkronisasi ke server.", "Peringatan");
        }
        setVisible(false);
      } else {
        if (typeof window !== "undefined" && Notification.permission === "denied") {
          toast.info(
            "Izin notifikasi diblokir oleh browser. Anda dapat mengubahnya di pengaturan situs browser.",
            "Izin Ditolak"
          );
        } else {
          toast.error(
            "Gagal mendaftarkan Web Push (Push Service Error). Pastikan VAPID Key terkonfigurasi di env, serta browser Anda mengizinkan Push Service (bukan Mode Penyamaran/Incognito atau Brave Shields).",
            "Registration Failed"
          );
        }
        setVisible(false);
      }
    } catch (err) {
      console.error("[NotificationPrompt] Error enabling notifications:", err);
      toast.error("Terjadi kendala saat mengaktifkan notifikasi.", "Gagal");
    } finally {
      setIsRequesting(false);
    }
  };

  const handleDismiss = () => {
    localStorage.setItem("dismissed_fcm_prompt", "true");
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div className="mb-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-3.5 bg-white border border-slate-200 border-l-4 border-l-teal-internity rounded-sm shadow-xs animate-in fade-in slide-in-from-top-2 duration-200">
      <div className="flex items-start gap-3">
        <div className="p-2 bg-teal-internity/10 text-teal-internity rounded-xs shrink-0 mt-0.5">
          <Bell size={18} strokeWidth={2} />
        </div>
        <div>
          <h4 className="text-xs font-bold text-navy-internity leading-tight">
            Aktifkan Notifikasi Web
          </h4>
          <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
            Dapatkan pembaruan langsung terkait jurnal PKL, presensi harian, dan pengumuman sekolah di browser Anda.
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto justify-end pt-1 sm:pt-0">
        <button
          type="button"
          onClick={handleDismiss}
          className="px-2.5 py-1.5 text-xs font-medium text-slate-500 hover:text-navy-internity hover:bg-slate-50 rounded-sm transition-colors cursor-pointer"
        >
          Nanti Saja
        </button>
        <button
          type="button"
          onClick={handleEnable}
          disabled={isRequesting}
          className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-teal-internity text-white hover:bg-teal-hover-internity rounded-sm transition-colors cursor-pointer disabled:opacity-50"
        >
          {isRequesting ? (
            <>
              <Loader2 size={13} className="animate-spin" />
              <span>Memproses...</span>
            </>
          ) : (
            <>
              <Bell size={13} />
              <span>Aktifkan</span>
            </>
          )}
        </button>
        <button
          type="button"
          onClick={handleDismiss}
          className="p-1 text-slate-500 hover:text-navy-internity rounded-xs transition-colors cursor-pointer sm:ml-1"
          title="Tutup"
        >
          <X size={15} />
        </button>
      </div>
    </div>
  );
}
