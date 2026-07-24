"use client";

import React, { useEffect, useState, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { useLayout } from "@/context/LayoutContext";
import { RoleAdmin, PermissionGroup } from "@/types";
import { useAuth } from "@/context/AuthContext";
import Button from "@/components/ui/Button";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell, TablePagination } from "@/components/ui/Table";
import Input from "@/components/ui/Input";
import SearchInput from "@/components/ui/SearchInput";
import Select from "@/components/ui/Select";
import Toast from "@/components/ui/Toast";
import SubpageHeader from "@/components/ui/SubpageHeader";
import { 
  Key, 
  Save, 
  RefreshCw, 
  ArrowLeft,
  Info,
  Search
} from "lucide-react";

const MATRIX_ACTIONS = [
  { key: "C", label: "Create" },
  { key: "R", label: "Read" },
  { key: "U", label: "Update" },
  { key: "D", label: "Delete" },
  { key: "A", label: "Approve" },
  { key: "E", label: "Export" },
];

// Helper function to group flat permissions from the backend into module matrices
function groupPermissions(flatPermissions: any[]): PermissionGroup[] {
  if (!Array.isArray(flatPermissions)) return [];

  const groupsMap: { [key: string]: PermissionGroup } = {};

  flatPermissions.forEach((perm) => {
    if (!perm) return;
    const resource = perm.resource || {};
    const module = resource.module || { code: "other", name: "Lainnya" };

    const groupKey = module.code || "other";
    const groupLabel = module.name || "Lainnya";

    if (!groupsMap[groupKey]) {
      groupsMap[groupKey] = {
        group: groupKey,
        label: groupLabel,
        modules: [],
      };
    }

    const moduleKey = resource.code || "other_resource";
    const moduleLabel = resource.name || "Resource Lainnya";

    let existingModule = groupsMap[groupKey].modules.find((m) => m.resource === moduleKey);
    if (!existingModule) {
      existingModule = {
        resource: moduleKey,
        label: moduleLabel,
        actions: [],
      };
      groupsMap[groupKey].modules.push(existingModule);
    }

    existingModule.actions.push({
      id: perm.id,
      code: perm.code || "",
      action: perm.action || "",
    });
  });

  return Object.values(groupsMap);
}

export default function RoleDetailPage() {
  const { hasRole, hasPermission, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const params = useParams();
  const router = useRouter();
  
  const roleId = params.id as string;

  const [role, setRole] = useState<RoleAdmin | null>(null);
  const [rolePermissions, setRolePermissions] = useState<number[]>([]);
  const [moduleSearch, setModuleSearch] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);

  
  const canRead = hasRole("Super Admin") || hasPermission("rbac:read");
  const canCreate = hasRole("Super Admin") || hasPermission("rbac:create");
  const canUpdate = hasRole("Super Admin") || hasPermission("rbac:update");
  const canDelete = hasRole("Super Admin") || hasPermission("rbac:delete");

  // Cek hak akses
  useEffect(() => {
    if (!authLoading && !canUpdate && !canRead) {
      router.push("/dashboard");
    }
  }, [authLoading, canUpdate, canRead, router]);

  // Sinkronisasi judul header halaman dengan Layout Context
  useEffect(() => {
    if (role) {
      setHeaderTitle(`Akses Kontrol (RBAC) > Hak Akses: ${role.name}`);
    } else {
      setHeaderTitle("Akses Kontrol (RBAC) > Hak Akses");
    }
  }, [role, setHeaderTitle]);

  // Clean up title on unmount only
  useEffect(() => {
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  // ==========================================
  //  MANUAL FETCHING STATE
  // ==========================================
  const [roles, setRoles] = useState<RoleAdmin[]>([]);
  const [permissionGroups, setPermissionGroups] = useState<PermissionGroup[]>([]);
  const [activePermsData, setActivePermsData] = useState<number[]>([]);

  const [isRolesLoading, setIsRolesLoading] = useState(true);
  const [isPermsLoading, setIsPermsLoading] = useState(true);
  const [isActiveLoading, setIsActiveLoading] = useState(true);

  const fetchRoleDataAndPermissions = async () => {
    if (authLoading || (!canUpdate && !canRead) || !roleId) return;
    try {
      setIsRolesLoading(true);
      setIsPermsLoading(true);
      setIsActiveLoading(true);

      const [rolesRes, permsRes, activePermsRes] = await Promise.all([
        api.get("/v1/system/roles"),
        api.get("/v1/system/permissions"),
        api.get(`/v1/system/roles/${roleId}/permissions`)
      ]);

      const fetchedRoles = rolesRes.data || [];
      setRoles(fetchedRoles);
      const currentRole = fetchedRoles.find((r: RoleAdmin) => r.id === parseInt(roleId));
      if (currentRole) setRole(currentRole);

      setPermissionGroups(groupPermissions(permsRes.data || []));

      const activePerms = activePermsRes.data || [];
      setActivePermsData(activePerms);
      setRolePermissions(activePerms);
      setIsInitialized(true);
    } catch (err) {
      console.error(err);
    } finally {
      setIsRolesLoading(false);
      setIsPermsLoading(false);
      setIsActiveLoading(false);
    }
  };

  useEffect(() => {
    fetchRoleDataAndPermissions();
  }, [roleId, authLoading]);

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

  // Pilih atau batalkan semua izin dalam satu kolom aksi (Filament Shield Style)
  const handleToggleColumnAll = (actionLabel: string) => {
    const actionIds: number[] = [];
    permissionGroups.forEach((group: PermissionGroup) => {
      group.modules.forEach((module: any) => {
        const act = module.actions.find((a: any) => a.action && a.action.toLowerCase() === actionLabel.toLowerCase());
        if (act) {
          actionIds.push(act.id);
        }
      });
    });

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
  const isSavingRef = useRef(false);
  const [toast, setToast] = useState({ open: false, title: "", msg: "", type: "error" as "success" | "info" | "error" });

  const showToast = (title: string, msg: string, type: "success" | "info" | "error" = "error") => {
    setToast({ open: true, title, msg, type });
  };

  const handleSavePermissions = async () => {
    if (isSavingRef.current || !roleId) return;
    isSavingRef.current = true;
    setIsSaving(true);

    try {
      const res = await api.put(`/v1/system/roles/${roleId}/permissions`, {
        permission_ids: rolePermissions.map(Number),
      });
      
      sessionStorage.setItem("alert_message_success", "Hak akses peran berhasil diperbarui!");
      router.push("/dashboard/rbac");
    } catch (err) {
      console.error("Failed to sync permissions:", err);
      showToast("Operasi Gagal", "Gagal memperbarui hak akses. Silakan coba kembali.", "error");
      isSavingRef.current = false;
      setIsSaving(false);
    }
  };

  
  const isLoading = isRolesLoading || isPermsLoading || isActiveLoading;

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
        onClose={() => setToast((prev) => ({ ...prev, open: false }))}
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
          <p className="text-sm md:text-base text-zinc-500 leading-normal">
            Kelola matriks perizinan modul yang dapat diakses oleh peran {role?.name || "..."}.
          </p>
        </div>
      </div>

      <div className="rounded-lg border border-zinc-200 bg-white p-6 shadow-sm space-y-6">
        
        <div className="border-b border-zinc-200 pb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-zinc-950 flex items-center gap-2 tracking-wide uppercase">
              <Key size={14} className="text-zinc-500" />
              Matriks Otorisasi
            </h3>
            <p className="text-sm md:text-base text-zinc-500 mt-1">
              Centang fungsionalitas sistem yang diperbolehkan untuk peran ini.
            </p>
          </div>
          <div className="relative w-full sm:w-72">
            <input
              type="text"
              placeholder="Cari nama modul / resource..."
              value={moduleSearch}
              onChange={(e) => setModuleSearch(e.target.value)}
              className="w-full rounded-md border border-zinc-200 bg-white pl-9 pr-3 py-2 text-sm text-zinc-900 outline-none focus:border-zinc-500 transition"
            />
            <Search className="absolute left-3 top-2.5 text-zinc-400" size={14} />
          </div>
        </div>

        {role?.name === "Super Admin" && (
          <div className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm md:text-base font-semibold text-amber-800">
            <Info className="shrink-0 mt-0.5" size={18} />
            <div className="space-y-1">
              <span className="block font-bold">Hak Akses Super Admin Bersifat Mutlak</span>
              <span className="block font-medium leading-relaxed">
                Peran 'Super Admin' memiliki hak akses penuh ke seluruh fungsionalitas sistem secara otomatis (bypassed). Hak akses ini tidak disimpan di tabel relasi database fungsional secara manual dan tidak dapat diubah.
              </span>
            </div>
          </div>
        )}

        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-20 space-y-2">
            <RefreshCw size={28} className="text-zinc-400 animate-spin" />
            <span className="text-sm md:text-base text-zinc-500">Memuat hak akses...</span>
          </div>
        ) : (
          <div className="space-y-8">
            {permissionGroups.map((group: PermissionGroup) => {
              const filteredModules = group.modules.filter((m: any) =>
                (m.label && m.label.toLowerCase().includes(moduleSearch.toLowerCase())) ||
                (m.resource && m.resource.toLowerCase().includes(moduleSearch.toLowerCase()))
              );

              if (filteredModules.length === 0) return null;

              return (
                <div key={group.group} className="space-y-3">
                  
                  <div className="bg-zinc-50 border-y border-zinc-200/80 px-4 py-2.5 text-sm md:text-base font-bold text-zinc-950 uppercase tracking-wider rounded-md">
                    {group.label}
                  </div>

                  <div className="hidden md:grid md:grid-cols-12 items-center px-4 py-2.5 text-sm md:text-base font-bold text-zinc-500 uppercase tracking-wider border-b border-zinc-200 bg-zinc-50/50">
                    <div className="col-span-5">Fungsionalitas / Modul</div>
                    <div className="col-span-7 grid grid-cols-6 text-center gap-2">
                      {MATRIX_ACTIONS.map((act: any) => (
                        <button
                          key={act.key}
                          type="button"
                          disabled={role?.name === "Super Admin"}
                          onClick={() => handleToggleColumnAll(act.label)}
                          className="truncate hover:text-zinc-950 hover:underline cursor-pointer font-bold text-sm md:text-base text-zinc-500 uppercase tracking-wider block w-full text-center disabled:no-underline disabled:cursor-not-allowed"
                          title={`Klik untuk centang/uncheck semua kolom fiter ${act.label}`}
                        >
                          {act.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="divide-y divide-zinc-200/60 border border-zinc-200 rounded-lg overflow-hidden bg-white">
                    {filteredModules.map((module: any) => {
                      const allChecked = module.actions.every((a: any) => rolePermissions.includes(a.id));
                      
                      return (
                        <div 
                          key={module.resource} 
                          className="flex flex-col md:grid md:grid-cols-12 items-start md:items-center gap-3 p-4 hover:bg-zinc-50/30 transition"
                        >
                          <div className="col-span-12 md:col-span-5 flex justify-between items-start md:block">
                            <div>
                              <span className="text-sm md:text-base font-bold text-zinc-950 block">{module.label}</span>
                              <span className="inline-block bg-zinc-100 border border-zinc-200 text-zinc-700 px-2 py-0.5 rounded font-mono text-sm md:text-base font-bold mt-1.5">{module.resource}</span>
                            </div>
                            <button
                              type="button"
                              disabled={role?.name === "Super Admin"}
                              onClick={() => handleToggleRowAll(module.actions)}
                              className={`text-sm md:text-base font-bold px-3 py-1 rounded border transition mt-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                                allChecked || role?.name === "Super Admin"
                                  ? "bg-zinc-950 border-zinc-950 text-white hover:bg-zinc-900"
                                  : "bg-white border-zinc-200 text-zinc-700 hover:bg-zinc-50 hover:text-zinc-900"
                              }`}
                            >
                              {allChecked ? "Uncheck All" : "Check All"}
                            </button>
                          </div>

                          <div className="col-span-12 md:col-span-7 w-full grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2 text-center">
                            {MATRIX_ACTIONS.map((act: any) => {
                              const matchedAction = module.actions.find(
                                (a: any) => a.action && a.action.toLowerCase() === act.label.toLowerCase()
                              );

                              if (!matchedAction) {
                                return (
                                  <div 
                                    key={act.key} 
                                    className="hidden md:flex h-8 items-center justify-center text-zinc-300 text-sm md:text-base font-medium"
                                  >
                                    —
                                  </div>
                                );
                              }

                              const isChecked = rolePermissions.includes(matchedAction.id);

                              return (
                                <label 
                                  key={act.key}
                                  className={`flex items-center justify-between md:justify-center gap-2 rounded border px-2.5 py-1.5 text-sm font-medium transition cursor-pointer select-none h-8 ${
                                    isChecked
                                      ? "bg-zinc-950 border-zinc-950 text-white shadow-sm"
                                      : "bg-white border-zinc-200 text-zinc-700 hover:bg-zinc-50 hover:border-zinc-300"
                                  }`}
                                >
                                  <span className="md:hidden text-zinc-500 font-semibold">{act.label}</span>
                                  
                                  <input
                                    type="checkbox"
                                    checked={isChecked || role?.name === "Super Admin"}
                                    disabled={role?.name === "Super Admin"}
                                    onChange={() => handleCheckboxChange(matchedAction.id)}
                                    className="h-3.5 w-3.5 rounded border-zinc-300 text-zinc-900 focus:ring-zinc-900 cursor-pointer accent-zinc-900 disabled:cursor-not-allowed"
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
              );
            })}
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
            disabled={isLoading || isSaving || role?.name === "Super Admin"}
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
