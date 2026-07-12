"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { RoleAdmin } from "@/types";
import Button from "@/components/ui/Button";
import AlertModal from "@/components/ui/AlertModal";
import Toast from "@/components/ui/Toast";
import { Shield, Users, RefreshCw, ChevronRight, AlertCircle, Plus, Trash2 } from "lucide-react";

export default function RbacPage() {
  const { hasRole, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();
  
  const [roles, setRoles] = useState<RoleAdmin[]>([]);
  const [isLoadingRoles, setIsLoadingRoles] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [successToast, setSuccessToast] = useState({ open: false, title: "", msg: "" });

  const [alertConfig, setAlertConfig] = useState<any>({
    isOpen: false,
    title: "",
    message: "",
    type: "error",
    showCancel: false,
    onConfirm: () => {}
  });

  // Cek hak akses: Hanya Super Admin yang diperbolehkan masuk halaman ini
  useEffect(() => {
    if (!authLoading) {
      if (!hasRole("Super Admin")) {
        router.push("/dashboard");
      }
    }
  }, [authLoading, hasRole, router]);

  // Sinkronisasi judul header halaman
  useEffect(() => {
    setHeaderTitle("Akses Kontrol (RBAC)");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  // Ambil daftar peran dari API backend
  const fetchRoles = async () => {
    try {
      setErrorMsg("");
      setIsLoadingRoles(true);
      const res = await api.get("/admin/roles");
      setRoles(res.data);
    } catch (err: any) {
      console.error("Failed to fetch roles:", err);
      setErrorMsg("Gagal memuat daftar Peran Pengguna. Pastikan Anda memiliki hak akses Super Admin.");
    } finally {
      setIsLoadingRoles(false);
    }
  };

  useEffect(() => {
    if (!authLoading && hasRole("Super Admin")) {
      fetchRoles();
    }
  }, [authLoading, hasRole]);

  // Aksi hapus peran pengguna
  const handleDeleteRole = (role: RoleAdmin) => {
    // Cegah penghapusan peran krusial seperti Super Admin
    if (role.name === "Super Admin") {
      showErrorAlert("Peran 'Super Admin' adalah peran sistem krusial dan tidak dapat dihapus.");
      return;
    }

    setAlertConfig({
      isOpen: true,
      title: "Hapus Peran Pengguna",
      message: `Apakah Anda yakin ingin menghapus peran '${role.name}'? Seluruh pemetaan izin otorisasi untuk peran ini akan dihapus permanen.`,
      type: "warning",
      showCancel: true,
      onConfirm: async () => {
        try {
          await api.delete(`/admin/roles/${role.id}`);
          showSuccessToast("Peran Dihapus", "Peran pengguna berhasil dihapus dari sistem.");
          fetchRoles();
        } catch (err: any) {
          console.error("Failed to delete role:", err);
          showErrorAlert("Gagal menghapus peran. Pastikan tidak ada pengguna yang sedang aktif menggunakan peran ini.");
        } finally {
          closeAlert();
        }
      }
    });
  };

  const showErrorAlert = (message: string) => {
    setAlertConfig({
      isOpen: true,
      title: "Operasi Gagal",
      message,
      type: "error",
      showCancel: false,
      onConfirm: closeAlert
    });
  };

  const showSuccessToast = (title: string, msg: string) => {
    setSuccessToast({ open: true, title, msg });
  };

  const closeAlert = () => {
    setAlertConfig((prev: any) => ({ ...prev, isOpen: false }));
  };

  if (authLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <RefreshCw size={28} className="text-zinc-400 animate-spin" />
      </div>
    );
  }

  if (!hasRole("Super Admin")) {
    return null;
  }

  return (
    <div className="space-y-6">
      
      <Toast
        isOpen={successToast.open}
        title={successToast.title}
        message={successToast.msg}
        type="success"
        onClose={() => setSuccessToast(prev => ({ ...prev, open: false }))}
        duration={3000}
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

      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="space-y-1">
          <h1 className="text-xl font-bold text-zinc-950 tracking-tight">Peran Pengguna & Otorisasi</h1>
          <p className="text-xs text-zinc-500">
            Kelola peran pengguna dan atur hak perizinan modul otorisasi <b>permissions</b> sistem.
          </p>
        </div>

        <Button
          variant="solid"
          size="sm"
          onClick={() => router.push("/dashboard/rbac/create")}
          className="flex items-center gap-1.5 shrink-0 self-start md:self-auto"
        >
          <Plus size={14} />
          Create Role
        </Button>
      </div>

      {errorMsg && (
        <div className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-3.5 text-xs font-semibold text-red-700">
          <AlertCircle className="shrink-0 mt-0.5" size={16} />
          <span>{errorMsg}</span>
        </div>
      )}

      {isLoadingRoles ? (
        <div className="flex flex-col items-center justify-center py-20 space-y-2 border border-zinc-200 bg-white rounded-lg shadow-sm">
          <RefreshCw size={28} className="text-zinc-400 animate-spin" />
          <span className="text-xs text-zinc-500">Memuat peran pengguna...</span>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {roles.map((role) => (
            <div
              key={role.id}
              className="rounded-lg border border-zinc-200 bg-white p-5 shadow-sm hover:shadow-md hover:border-zinc-300 transition flex flex-col justify-between space-y-4"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="rounded-md bg-zinc-50 border border-zinc-100 p-2.5 text-zinc-950">
                    <Shield size={20} />
                  </div>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded border bg-zinc-50 border-zinc-200 text-zinc-600">
                    {role.permissions_count} Izin Aktif
                  </span>
                </div>

                <div className="space-y-1">
                  <h3 className="text-sm font-bold text-zinc-900">{role.name}</h3>
                  <p className="text-xs text-zinc-500 flex items-center gap-1.5">
                    <Users size={12} />
                    {role.users_count} Pengguna Terdaftar
                  </p>
                </div>
              </div>

              <div className="flex gap-2 w-full">
                <button
                  onClick={() => router.push(`/dashboard/rbac/${role.id}`)}
                  className="flex-1 rounded-md border border-zinc-250 bg-zinc-50/50 py-2.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-950 hover:text-white hover:border-zinc-950 transition flex items-center justify-center gap-0.5 cursor-pointer"
                >
                  Kelola Hak Akses
                  <ChevronRight size={14} />
                </button>
                
                {role.name !== "Super Admin" && (
                  <button
                    onClick={() => handleDeleteRole(role)}
                    className="px-3 rounded-md border border-red-200 bg-red-50 text-red-600 hover:bg-red-600 hover:text-white hover:border-red-600 transition flex items-center justify-center gap-1 cursor-pointer"
                    title="Hapus Peran"
                  >
                    <Trash2 size={13} />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

    </div>
  );
}
