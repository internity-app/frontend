"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { useLayout } from "@/context/LayoutContext";
import { RoleAdmin, PermissionGroup } from "@/types";
import { useAuth } from "@/context/AuthContext";
import Button from "@/components/ui/Button";
import AlertModal from "@/components/ui/AlertModal";
import { 
  Key, 
  Save, 
  RefreshCw, 
  ArrowLeft
} from "lucide-react";

const MATRIX_ACTIONS = [
  { key: "C", label: "Create" },
  { key: "R", label: "Read" },
  { key: "U", label: "Update" },
  { key: "D", label: "Delete" },
  { key: "A", label: "Approve" },
  { key: "E", label: "Export" },
];

export default function RoleDetailPage() {
  const { hasRole, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const params = useParams();
  const router = useRouter();
  
  const roleId = params.id as string;

  const [role, setRole] = useState<RoleAdmin | null>(null);
  const [permissionGroups, setPermissionGroups] = useState<PermissionGroup[]>([]);
  const [rolePermissions, setRolePermissions] = useState<number[]>([]);
  
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const [alertConfig, setAlertConfig] = useState<any>({
    isOpen: false,
    title: "",
    message: "",
    type: "error"
  });

  // Cek hak akses: Hanya Super Admin yang diperbolehkan masuk halaman ini
  useEffect(() => {
    if (!authLoading) {
      if (!hasRole("Super Admin")) {
        router.push("/dashboard");
      }
    }
  }, [authLoading, hasRole, router]);

  // Sinkronisasi judul header halaman dengan Layout Context
  useEffect(() => {
    if (role) {
      setHeaderTitle(`Akses Kontrol (RBAC) > Hak Akses: ${role.name}`);
    } else {
      setHeaderTitle("Akses Kontrol (RBAC) > Hak Akses");
    }
    return () => setHeaderTitle("");
  }, [role, setHeaderTitle]);

  // Ambil detail peran, izin aktif, dan daftar grup izin dari backend
  useEffect(() => {
    async function loadData() {
      if (!roleId) return;
      try {
        setIsLoading(true);

        const rolesRes = await api.get("/admin/roles");
        const currentRole = rolesRes.data.find((r: RoleAdmin) => r.id === parseInt(roleId));
        if (currentRole) {
          setRole(currentRole);
        } else {
          showErrorAlert("Peran Pengguna tidak ditemukan.");
        }

        const permsRes = await api.get("/admin/permissions");
        setPermissionGroups(permsRes.data);

        const activeRes = await api.get(`/admin/roles/${roleId}/permissions`);
        setRolePermissions(activeRes.data);

      } catch (err: any) {
        console.error("Failed to load permission details:", err);
        showErrorAlert("Gagal memuat konfigurasi Hak Akses. Pastikan server aktif.");
      } finally {
        setIsLoading(false);
      }
    }
    if (!authLoading && hasRole("Super Admin")) {
      loadData();
    }
  }, [roleId, authLoading, hasRole]);

  // Ubah status pilihan izin modul
  const handleCheckboxChange = (permissionId: number) => {
    setRolePermissions((prev) => {
      if (prev.includes(permissionId)) {
        return prev.filter((id) => id !== permissionId);
      } else {
        return [...prev, permissionId];
      }
    });
  };

  // Pilih atau batalkan semua izin dalam satu baris modul
  const handleToggleRowAll = (moduleActions: { id: number }[]) => {
    const actionIds = moduleActions.map((a) => a.id);
    const allChecked = actionIds.every((id) => rolePermissions.includes(id));

    if (allChecked) {
      setRolePermissions((prev) => prev.filter((id) => !actionIds.includes(id)));
    } else {
      setRolePermissions((prev) => {
        const added = actionIds.filter((id) => !prev.includes(id));
        return [...prev, ...added];
      });
    }
  };

  // Simpan perubahan hak akses peran ke backend
  const handleSavePermissions = async () => {
    if (!roleId) return;
    setIsSaving(true);

    try {
      const res = await api.put(`/admin/roles/${roleId}/permissions`, {
        permission_ids: rolePermissions,
      });
      
      sessionStorage.setItem("alert_message_success", res.data.message || "Hak akses peran berhasil diperbarui!");
      router.push("/dashboard/rbac");
    } catch (err) {
      console.error("Failed to sync permissions:", err);
      showErrorAlert("Gagal memperbarui hak akses. Silakan coba kembali.");
    } finally {
      setIsSaving(false);
    }
  };

  const showErrorAlert = (message: string) => {
    setAlertConfig({
      isOpen: true,
      title: "Operasi Gagal",
      message,
      type: "error"
    });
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
      
      <AlertModal
        isOpen={alertConfig.isOpen}
        title={alertConfig.title}
        message={alertConfig.message}
        type={alertConfig.type}
        onClose={closeAlert}
      />

      <div className="flex items-center gap-4 bg-white border border-zinc-200 p-5 rounded-lg shadow-sm">
        <button
          onClick={() => router.push("/dashboard/rbac")}
          className="rounded-md border border-zinc-200 bg-white p-2.5 text-zinc-500 hover:bg-zinc-50 hover:text-zinc-800 transition cursor-pointer"
          title="Kembali ke Daftar Peran"
        >
          <ArrowLeft size={16} />
        </button>
        <div className="space-y-0.5">
          <h2 className="text-base md:text-xl font-bold text-zinc-950 tracking-tight flex items-center gap-2">
            <Key size={24} className="text-zinc-500" />
            Hak Akses Peran: {role?.name || "Loading..."}
          </h2>
          <p className="text-xs md:text-sm text-zinc-500 leading-normal">
            Kelola matriks perizinan modul yang dapat diakses oleh peran {role?.name || "..."}.
          </p>
        </div>
      </div>

      <div className="rounded-lg border border-zinc-200 bg-white p-6 shadow-sm space-y-6">
        
        <div className="border-b border-zinc-200 pb-4">
          <h3 className="text-sm font-bold text-zinc-950 flex items-center gap-2 tracking-wide uppercase">
            <Key size={14} className="text-zinc-500" />
            Matriks Otorisasi
          </h3>
          <p className="text-xs text-zinc-500 mt-1">
            Centang fungsionalitas sistem yang diperbolehkan untuk peran ini.
          </p>
        </div>

        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-20 space-y-2">
            <RefreshCw size={28} className="text-zinc-400 animate-spin" />
            <span className="text-xs text-zinc-500">Memuat hak akses...</span>
          </div>
        ) : (
          <div className="space-y-8">
            {permissionGroups.map((group) => (
              <div key={group.group} className="space-y-3">
                
                <div className="bg-zinc-50 border-y border-zinc-200/80 px-4 py-2.5 text-xs font-bold text-zinc-900 uppercase tracking-wider rounded-md">
                  {group.label}
                </div>

                <div className="hidden md:grid md:grid-cols-12 items-center px-4 py-2.5 text-xs font-bold text-zinc-500 uppercase tracking-wider border-b border-zinc-100">
                  <div className="col-span-5">Fungsionalitas / Modul</div>
                  <div className="col-span-7 grid grid-cols-6 text-center gap-2">
                    {MATRIX_ACTIONS.map((act) => (
                      <div key={act.key} className="truncate" title={act.label}>
                        {act.label}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="divide-y divide-zinc-200/60 border border-zinc-200 rounded-lg overflow-hidden bg-white">
                  {group.modules.map((module) => {
                    const allChecked = module.actions.every((a) => rolePermissions.includes(a.id));
                    
                    return (
                      <div 
                        key={module.resource} 
                        className="flex flex-col md:grid md:grid-cols-12 items-start md:items-center gap-3 p-4 hover:bg-zinc-50/30 transition"
                      >
                        <div className="col-span-12 md:col-span-5 flex justify-between items-start md:block">
                          <div>
                            <span className="text-xs md:text-sm font-bold text-zinc-950 block">{module.label}</span>
                            <span className="inline-block bg-zinc-100 border border-zinc-200 text-zinc-700 px-2 py-0.5 rounded font-mono text-[10px] md:text-[11px] font-bold mt-1.5">{module.resource}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleToggleRowAll(module.actions)}
                            className={`text-xs font-bold px-3 py-1 rounded border transition mt-2 cursor-pointer ${
                              allChecked
                                ? "bg-zinc-900 border-zinc-900 text-white hover:bg-zinc-800"
                                : "bg-white border-zinc-200 text-zinc-700 hover:bg-zinc-50 hover:text-zinc-900"
                            }`}
                          >
                            {allChecked ? "Uncheck All" : "Check All"}
                          </button>
                        </div>

                        <div className="col-span-12 md:col-span-7 w-full grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2 text-center">
                          {MATRIX_ACTIONS.map((act) => {
                            const matchedAction = module.actions.find(
                              (a) => a.action.toLowerCase() === act.label.toLowerCase()
                            );

                            if (!matchedAction) {
                              return (
                                <div 
                                  key={act.key} 
                                  className="hidden md:flex h-8 items-center justify-center text-zinc-300 text-xs font-medium"
                                >
                                  —
                                </div>
                              );
                            }

                            const isChecked = rolePermissions.includes(matchedAction.id);

                            return (
                              <label 
                                key={act.key}
                                className={`flex items-center justify-between md:justify-center gap-2 rounded border px-2.5 py-1.5 text-[10px] font-medium transition cursor-pointer select-none h-8 ${
                                  isChecked
                                    ? "bg-zinc-900 border-zinc-900 text-white shadow-sm"
                                    : "bg-white border-zinc-200 text-zinc-700 hover:bg-zinc-50 hover:border-zinc-300"
                                }`}
                              >
                                <span className="md:hidden text-zinc-500 font-semibold">{act.label}</span>
                                
                                <input
                                  type="checkbox"
                                  checked={isChecked}
                                  onChange={() => handleCheckboxChange(matchedAction.id)}
                                  className="h-3.5 w-3.5 rounded border-zinc-300 text-zinc-900 focus:ring-zinc-900 cursor-pointer accent-zinc-900"
                                />
                              </label>
                            );
                          })}
                        </div>

                      </div>
                    );
                  })}
                </div>

              </div>
            ))}
          </div>
        )}

        <div className="flex justify-end gap-2 border-t border-zinc-200 pt-4 mt-6">
          <Button
            variant="outline"
            onClick={() => router.push("/dashboard/rbac")}
          >
            Batal
          </Button>
          <Button
            variant="solid"
            onClick={handleSavePermissions}
            disabled={isLoading || isSaving}
            isLoading={isSaving}
            className="flex items-center gap-1.5"
          >
            <Save size={14} />
            Simpan Perubahan
          </Button>
        </div>

      </div>

    </div>
  );
}
