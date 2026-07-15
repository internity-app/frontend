"use client";

import React, { useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import { 
  Users, 
  CheckCircle, 
  FileText,
  Shield,
  Key,
  Building2,
  School,
  Info,
  RefreshCw,
  AlertCircle
} from "lucide-react";

export default function DashboardPage() {
  const { user } = useAuth();
  
  const [dashboardData, setDashboardData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  // Ambil data ringkasan dashboard saat pertama kali masuk halaman
  useEffect(() => {
    async function fetchDashboard() {
      try {
        setErrorMsg("");
        setIsLoading(true);
        const res = await api.get("/dashboard");
        setDashboardData(res.data);
      } catch (err: any) {
        console.error("Failed to load dashboard:", err);
        setErrorMsg("Gagal memuat ringkasan dashboard dari backend.");
      } finally {
        setIsLoading(false);
      }
    }
    fetchDashboard();
  }, []);

  const getWidgetLabel = (key: string) => {
    switch (key) {
      case "total_users": return "Total Pengguna";
      case "total_roles": return "Total Peran (Roles)";
      case "total_permissions": return "Total Hak Akses (Permissions)";
      case "total_students": return "Total Siswa Terdaftar";
      case "active_placements": return "Penempatan Aktif";
      case "total_companies": return "Total Perusahaan Mitra";
      case "pending_placements": return "Menunggu Penempatan";
      case "jurusan": return "Program Keahlian (Jurusan)";
      case "kelas": return "Kelas Bimbingan";
      case "perusahaan": return "Mitra Industri";
      case "total_staff": return "Total Staf Pembimbing";
      case "attendance_status": return "Status Presensi Hari Ini";
      default: return key.replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase());
    }
  };

  const getWidgetIcon = (key: string) => {
    switch (key) {
      case "total_users":
      case "total_students":
      case "total_staff":
        return Users;
      case "total_roles":
        return Shield;
      case "total_permissions":
        return Key;
      case "active_placements":
      case "pending_placements":
        return FileText;
      case "total_companies":
      case "perusahaan":
        return Building2;
      case "jurusan":
      case "kelas":
        return School;
      case "attendance_status":
        return CheckCircle;
      default:
        return Info;
    }
  };

  const greeting = dashboardData?.greeting || `Selamat datang kembali, ${user?.full_name || "Pengguna"}`;
  const primaryRole = dashboardData?.primary_role || (user?.roles?.[0]?.name || "Peran Pengguna");
  
  // Perataan (flattening) objek widget terenkapsulasi peran dari backend
  const rawWidgets = dashboardData?.widgets || {};
  const widgets: any = {};
  
  Object.keys(rawWidgets).forEach((roleKey) => {
    const roleWidget = rawWidgets[roleKey];
    if (typeof roleWidget === "object" && roleWidget !== null) {
      Object.keys(roleWidget).forEach((metricKey) => {
        widgets[metricKey] = roleWidget[metricKey];
      });
    } else {
      widgets[roleKey] = roleWidget;
    }
  });

  // Pisahkan metrik angka/kartu dari informasi status sistem
  const cardWidgetKeys = Object.keys(widgets).filter(
    (key) => key !== "status" && key !== "info"
  );

  const systemStatus = widgets.status || widgets.info || null;

  return (
    <div className="space-y-6">
      
      <div className="space-y-1">
        <h1 className="text-xl md:text-2xl font-bold text-zinc-950 tracking-tight">
          {greeting}
        </h1>
        <p className="text-sm md:text-base text-zinc-500">
          Anda masuk sebagai <span className="font-semibold text-zinc-800">{primaryRole}</span>. Berikut ringkasan aktivitas sistem Anda hari ini.
        </p>
      </div>

      {errorMsg && (
        <div className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-3.5 text-xs font-semibold text-red-700">
          <AlertCircle size={16} className="shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      {!isLoading && systemStatus && (
        <div className="flex items-center gap-3 rounded-lg border border-zinc-200 bg-white p-4 shadow-sm max-w-2xl">
          <Info className="text-zinc-500 shrink-0 mt-0.5" size={32} />
          <div>
            <h4 className="text-sm md:text-base font-bold text-zinc-950">Notifikasi Sistem</h4>
            <p className="text-sm md:text-base text-zinc-500 mt-0.5">{systemStatus}</p>
          </div>
        </div>
      )}

      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-20 space-y-2 border border-zinc-200 bg-white rounded-lg shadow-sm">
          <RefreshCw size={28} className="text-zinc-400 animate-spin" />
          <span className="text-xs text-zinc-500">Memproses widget dashboard...</span>
        </div>
      ) : (
        <>
          {cardWidgetKeys.length > 0 ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {cardWidgetKeys.map((key) => {
                const Icon = getWidgetIcon(key);
                const value = widgets[key];
                
                return (
                  <div 
                    key={key}
                    className="rounded-lg border border-zinc-200 bg-white p-5 shadow-sm flex items-center justify-between hover:shadow-md hover:border-zinc-300 transition"
                  >
                    <div className="space-y-1.5">
                      <span className="text-[10px] md:text-sm font-bold text-zinc-600 uppercase tracking-wider block">
                        {getWidgetLabel(key)}
                      </span>
                      <p className="text-lg md:text-xl font-bold text-zinc-950">
                        {typeof value === "number" || typeof value === "string" ? value : JSON.stringify(value)}
                      </p>
                    </div>
                    <div className="rounded-md bg-zinc-50 border border-zinc-100 p-2.5 text-zinc-950">
                      <Icon size={24} />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="rounded-lg border border-zinc-200 bg-white p-8 text-center space-y-3">
              <Info className="mx-auto text-zinc-400" size={32} />
              <p className="text-xs text-zinc-500">Tidak ada metrik statistik aktif untuk peran Anda.</p>
            </div>
          )}
        </>
      )}

    </div>
  );
}
