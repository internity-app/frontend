"use client";

import React, { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { RoleAdmin } from "@/types";
import Button from "@/components/ui/Button";
import AlertModal from "@/components/ui/AlertModal";
import Toast from "@/components/ui/Toast";
import { Shield, Users, RefreshCw, ChevronRight, AlertCircle, Plus, Trash2, GraduationCap, Briefcase, User, KeyRound } from "lucide-react";

export default function RbacPage() {
  const { hasRole, hasPermission, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();
  
  const [errorMsg, setErrorMsg] = useState("");
  
  // Toast notifications state
  const [toast, setToast] = useState({ 
    open: false, 
    title: "", 
    msg: "", 
    type: "success" as "success" | "info" | "error" 
  });

  const [alertConfig, setAlertConfig] = useState<any>({
    isOpen: false,
    title: "",
    message: "",
    type: "error",
    showCancel: false,
    onConfirm: () => {}
  });

  const canRead = hasRole("Super Admin") || hasPermission("rbac:read");
  const canCreate = hasRole("Super Admin") || hasPermission("rbac:create");
  const canUpdate = hasRole("Super Admin") || hasPermission("rbac:update");
  const canDelete = hasRole("Super Admin") || hasPermission("rbac:delete");

  // Cek hak akses
  useEffect(() => {
    if (!authLoading && !canRead) {
      router.push("/dashboard");
    }
  }, [authLoading, canRead, router]);

  // Sinkronisasi judul header halaman
  useEffect(() => {
    setHeaderTitle("Akses Kontrol (RBAC)");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const msg = sessionStorage.getItem("alert_message_success");
      if (msg) {
        showToast("Berhasil", msg, "success");
        sessionStorage.removeItem("alert_message_success");
      }
    }
  }, []);

  const showToast = (title: string, msg: string, type: "success" | "info" | "error" = "success") => {
    setToast({ open: true, title, msg, type });
  };

  const closeAlert = () => {
    setAlertConfig((prev: any) => ({ ...prev, isOpen: false }));
  };

  // ==========================================
  //  MANUAL FETCHING STATE
  // ==========================================
  const [roles, setRoles] = useState<RoleAdmin[]>([]);
  const [isLoadingRoles, setIsLoadingRoles] = useState(true);

  const fetchRoles = async () => {
    if (authLoading || !canRead) return;
    try {
      setIsLoadingRoles(true);
      setErrorMsg("");
      const res = await api.get("/v1/system/roles");
      setRoles(res.data || []);
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.response?.data?.message || "Gagal memuat peran pengguna.");
    } finally {
      setIsLoadingRoles(false);
    }
  };

  useEffect(() => {
    fetchRoles();
  }, [authLoading]);

  const [isDeleting, setIsDeleting] = useState(false);
  const isDeletingRef = useRef(false);

  // Aksi hapus peran pengguna
  const handleDeleteRole = (role: RoleAdmin) => {
    if (role.name === "Super Admin") {
      showToast("Tindakan Ditolak", "Peran 'Super Admin' adalah sistem utama dan tidak dapat dihapus.", "error");
      return;
    }

    setAlertConfig({
      isOpen: true,
      title: "Hapus Peran Pengguna",
      message: `Apakah Anda yakin ingin menghapus peran '${role.name}'? Seluruh pemetaan izin otorisasi untuk peran ini akan dihapus permanen.`,
      type: "warning",
      showCancel: true,
      onConfirm: async () => {
        if (isDeletingRef.current) return;
        isDeletingRef.current = true;
        setIsDeleting(true);
        try {
          await api.delete(`/v1/system/roles/${role.id}`);
          showToast("Peran Dihapus", "Peran pengguna berhasil dihapus dari sistem.", "success");
          fetchRoles();
        } catch (err: any) {
          console.error("Failed to delete role:", err);
          showToast("Gagal Menghapus", "Gagal menghapus peran. Pastikan tidak ada pengguna yang sedang aktif menggunakan peran ini.", "error");
        } finally {
          isDeletingRef.current = false;
          setIsDeleting(false);
          closeAlert();
        }
      }
    });
  };

  if (authLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <RefreshCw size={28} className="text-zinc-400 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      
      <Toast
        isOpen={toast.open}
        title={toast.title}
        message={toast.msg}
        type={toast.type}
        onClose={() => setToast(prev => ({ ...prev, open: false }))}
        duration={1500}
      />

      <AlertModal
        isOpen={alertConfig.isOpen}
        title={alertConfig.title}
        message={alertConfig.message}
        type={alertConfig.type}
        showCancel={alertConfig.showCancel}
        onConfirm={alertConfig.onConfirm}
        onClose={closeAlert}
      />
      {/* Header Halaman */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="text-xl md:text-2xl font-bold text-zinc-950 tracking-tight flex items-center gap-2">
            <Shield size={24} className="text-zinc-500 shrink-0" />
            Peran Pengguna & Otorisasi
          </h1>
          <p className="text-sm md:text-base text-zinc-500 leading-normal">
            Kelola peran pengguna dan atur hak perizinan modul otorisasi <b>permissions</b> sistem.
          </p>
        </div>

        <Button
          variant="solid"
          size="md"
          onClick={() => router.push("/dashboard/rbac/create")}
          className="flex items-center gap-1.5 shrink-0 self-start sm:self-auto shadow-sm"
        >
          <Plus size={14} />
          Create Role
        </Button>
      </div>

      {/* Stat Widgets */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-lg border border-zinc-200 border-l-4 border-l-primary bg-white p-4 flex items-center gap-4 shadow-sm transition duration-200 hover:shadow-md">
          <div className="rounded-lg bg-secondary/10 border border-secondary/20 p-3 text-secondary">
            <Shield size={24} />
          </div>
          <div>
            <span className="block text-zinc-500 text-[10px] font-bold uppercase tracking-wider">Total Peran</span>
            <span className="block text-xl md:text-2xl font-extrabold text-zinc-950">{roles.length} Peran</span>
          </div>
        </div>

        <div className="rounded-lg border border-zinc-200 border-l-4 border-l-primary bg-white p-4 flex items-center gap-4 shadow-sm transition duration-200 hover:shadow-md">
          <div className="rounded-lg bg-secondary/10 border border-secondary/20 p-3 text-secondary">
            <KeyRound size={24} />
          </div>
          <div>
            <span className="block text-zinc-500 text-[10px] font-bold uppercase tracking-wider">Modul Sistem</span>
            <span className="block text-xl md:text-2xl font-extrabold text-zinc-950">35 Modul</span>
          </div>
        </div>

        <div className="rounded-lg border border-zinc-200 border-l-4 border-l-primary bg-white p-4 flex items-center gap-4 shadow-sm transition duration-200 hover:shadow-md">
          <div className="rounded-lg bg-secondary/10 border border-secondary/20 p-3 text-secondary">
            <Users size={24} />
          </div>
          <div>
            <span className="block text-zinc-500 text-[10px] font-bold uppercase tracking-wider">Proteksi Sesi</span>
            <span className="block text-xl md:text-2xl font-extrabold text-zinc-950">Aktif (RBAC)</span>
          </div>
        </div>
      </div>

      {errorMsg && (
        <div className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-3.5 text-sm md:text-base font-semibold text-red-700">
          <AlertCircle className="shrink-0 mt-0.5" size={16} />
          <span>{errorMsg}</span>
        </div>
      )}

      {isLoadingRoles ? (
        <div className="flex flex-col items-center justify-center py-20 space-y-2 border border-zinc-200 bg-white rounded-lg shadow-sm">
          <RefreshCw size={28} className="text-zinc-400 animate-spin" />
          <span className="text-sm text-zinc-500 font-bold">Memuat peran pengguna...</span>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {roles.map((role: RoleAdmin) => {
            const getRoleBadgeConfig = (type?: string) => {
              const t = type?.toLowerCase() || "";
              if (t === "admin") {
                return {
                  label: "Admin Sistem",
                  classes: "bg-red-50 text-red-700 border-red-200",
                  icon: <Shield size={18} className="text-red-600" />
                };
              }
              if (t === "school") {
                return {
                  label: "Akademik SMK",
                  classes: "bg-blue-50 text-blue-700 border-blue-200",
                  icon: <GraduationCap size={18} className="text-blue-600" />
                };
              }
              if (t === "company") {
                return {
                  label: "Mitra Industri",
                  classes: "bg-emerald-50 text-emerald-700 border-emerald-200",
                  icon: <Briefcase size={18} className="text-emerald-600" />
                };
              }
              if (t === "student") {
                return {
                  label: "Peserta PKL",
                  classes: "bg-violet-50 text-violet-700 border-violet-200",
                  icon: <User size={18} className="text-violet-600" />
                };
              }
              if (t === "guardian") {
                return {
                  label: "Wali Siswa",
                  classes: "bg-amber-50 text-amber-700 border-amber-200",
                  icon: <Users size={18} className="text-amber-600" />
                };
              }
              return {
                label: "Umum",
                classes: "bg-zinc-50 text-zinc-700 border-zinc-200",
                icon: <Shield size={18} className="text-zinc-600" />
              };
            };

            const config = getRoleBadgeConfig(role.role_type);
            const permissionsList = role.permissions || [];

            return (
              <div
                key={role.id}
                className="rounded-lg border border-zinc-200 bg-white p-5 shadow-sm hover:shadow-md hover:border-zinc-300 hover:-translate-y-0.5 transition duration-200 flex flex-col justify-between space-y-4"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="rounded-md bg-zinc-50 border border-zinc-100 p-2.5">
                      {config.icon}
                    </div>
                    <span className={`text-sm font-bold px-2.5 py-1 rounded border uppercase tracking-wider ${config.classes}`}>
                      {config.label}
                    </span>
                  </div>

                  <div className="space-y-2">
                    <h3 className="text-lg md:text-xl font-extrabold text-zinc-950 tracking-tight">{role.name}</h3>
                    <p className="text-sm md:text-base text-zinc-500 font-medium leading-relaxed line-clamp-2 min-h-10">
                      {role.description || "Tidak ada deskripsi peran."}
                    </p>
                  </div>

                  {/* Permissions Preview */}
                  <div className="space-y-2 border-t border-zinc-100 pt-3">
                    <span className="block text-zinc-400 font-bold uppercase tracking-wider text-sm">Wewenang Modul</span>
                    {role.name === "Super Admin" ? (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 border border-amber-200 px-3 py-1 text-sm font-bold text-amber-700 uppercase tracking-wide">
                        Akses Penuh (Bypass)
                      </span>
                    ) : permissionsList.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {permissionsList.slice(0, 3).map((p: any) => (
                          <span key={p.id} className="font-mono text-zinc-600 bg-zinc-50 border border-zinc-200 px-2 py-0.5 rounded text-sm font-bold tracking-tight">
                            {p.code}
                          </span>
                        ))}
                        {permissionsList.length > 3 && (
                          <span className="font-mono text-zinc-400 bg-zinc-50 border border-zinc-100 px-2 py-0.5 rounded text-sm font-bold">
                            +{permissionsList.length - 3} lainnya
                          </span>
                        )}
                      </div>
                    ) : (
                      <span className="text-sm text-zinc-400 italic block font-medium">
                        Belum ada wewenang dikonfigurasi.
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex gap-2 w-full pt-3 border-t border-zinc-100">
                  <button
                    onClick={() => router.push(`/dashboard/rbac/${role.id}`)}
                    className="flex-1 rounded-md border border-zinc-200 bg-zinc-50/50 py-2.5 text-sm md:text-base font-bold text-zinc-700 hover:bg-zinc-950 hover:text-white hover:border-zinc-950 transition flex items-center justify-center gap-0.5 cursor-pointer"
                  >
                    Kelola Hak Akses
                    <ChevronRight size={14} />
                  </button>
                  
                  {role.name !== "Super Admin" && role.role_type !== "admin" && (
                    <button
                      onClick={() => handleDeleteRole(role)}
                      className="px-3.5 rounded-md border border-red-200 bg-red-50 text-red-600 hover:bg-red-600 hover:text-white hover:border-red-600 transition flex items-center justify-center gap-1 cursor-pointer"
                      title="Hapus Peran"
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

    </div>
  );
}
