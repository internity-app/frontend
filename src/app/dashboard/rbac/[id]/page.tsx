"use client";

import React, { useEffect, useState, use } from "react";
import { useParams, useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { useLayout } from "@/context/LayoutContext";
import { RoleAdmin, PermissionGroup } from "@/types";
import Button from "@/components/ui/Button";
import { 
  Key, 
  Save, 
  RefreshCw, 
  AlertCircle, 
  ArrowLeft,
  ShieldCheck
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
  const { setHeaderTitle } = useLayout();
  const params = useParams();
  const router = useRouter();
  
  const roleId = params.id as string;

  const [role, setRole] = useState<RoleAdmin | null>(null);
  const [permissionGroups, setPermissionGroups] = useState<PermissionGroup[]>([]);
  const [rolePermissions, setRolePermissions] = useState<number[]>([]);
  
  // Loading & State messages
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  // Sync title with Layout Context
  useEffect(() => {
    if (role) {
      setHeaderTitle(`Akses Kontrol (RBAC) > Hak Akses: ${role.name}`);
    } else {
      setHeaderTitle("Akses Kontrol (RBAC) > Hak Akses");
    }
    return () => setHeaderTitle("");
  }, [role, setHeaderTitle]);

  // Fetch Role Details, Active Permissions, and Grouped Permissions
  useEffect(() => {
    async function loadData() {
      if (!roleId) return;
      try {
        setErrorMsg("");
        setIsLoading(true);

        // 1. Fetch all roles to find current role name
        const rolesRes = await api.get("/admin/roles");
        const currentRole = rolesRes.data.find((r: RoleAdmin) => r.id === parseInt(roleId));
        if (currentRole) {
          setRole(currentRole);
        } else {
          setErrorMsg("Peran Pengguna tidak ditemukan.");
        }

        // 2. Fetch all grouped permissions
        const permsRes = await api.get("/admin/permissions");
        setPermissionGroups(permsRes.data);

        // 3. Fetch active permissions for this role
        const activeRes = await api.get(`/admin/roles/${roleId}/permissions`);
        setRolePermissions(activeRes.data);

      } catch (err: any) {
        console.error("Failed to load permission details:", err);
        setErrorMsg("Gagal memuat konfigurasi Hak Akses. Pastikan server aktif.");
      } finally {
        setIsLoading(false);
      }
    }
    loadData();
  }, [roleId]);

  // Toggle permission check state
  const handleCheckboxChange = (permissionId: number) => {
    setRolePermissions((prev) => {
      if (prev.includes(permissionId)) {
        return prev.filter((id) => id !== permissionId);
      } else {
        return [...prev, permissionId];
      }
    });
  };

  // Toggle all permissions inside a single module row
  const handleToggleRowAll = (moduleActions: { id: number }[]) => {
    const actionIds = moduleActions.map((a) => a.id);
    const allChecked = actionIds.every((id) => rolePermissions.includes(id));

    if (allChecked) {
      // Uncheck all in this row
      setRolePermissions((prev) => prev.filter((id) => !actionIds.includes(id)));
    } else {
      // Check all in this row
      setRolePermissions((prev) => {
        const added = actionIds.filter((id) => !prev.includes(id));
        return [...prev, ...added];
      });
    }
  };

  // Sync / Save permission changes to the backend
  const handleSavePermissions = async () => {
    if (!roleId) return;
    setIsSaving(true);
    setSuccessMsg("");
    setErrorMsg("");

    try {
      const res = await api.put(`/admin/roles/${roleId}/permissions`, {
        permission_ids: rolePermissions,
      });
      setSuccessMsg(res.data.message || "Hak akses berhasil diperbarui.");
    } catch (err) {
      console.error("Failed to sync permissions:", err);
      setErrorMsg("Gagal memperbarui hak akses. Silakan coba kembali.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Back to roles button header */}
      <div className="flex items-center gap-4 bg-white border border-zinc-200 p-5 rounded-lg shadow-sm">
        <button
          onClick={() => router.push("/dashboard/rbac")}
          className="rounded-md border border-zinc-200 bg-white p-2.5 text-zinc-500 hover:bg-zinc-50 hover:text-zinc-800 transition"
          title="Kembali ke Daftar Peran"
        >
          <ArrowLeft size={16} />
        </button>
        <div className="space-y-0.5">
          <h2 className="text-base font-bold text-zinc-950 tracking-tight">
            Hak Akses Peran: {role?.name || "Loading..."}
          </h2>
          <p className="text-xs text-zinc-500 leading-normal">
            Kelola matriks perizinan modul yang dapat diakses oleh peran {role?.name || "..."}.
          </p>
        </div>
      </div>

      {/* Global Alert Banners */}
      {errorMsg && (
        <div className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-3.5 text-xs font-semibold text-red-700">
          <AlertCircle size={16} className="shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      {successMsg && (
        <div className="flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 p-3.5 text-xs font-semibold text-emerald-700">
          <ShieldCheck size={16} className="shrink-0 mt-0.5" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Permissions Matrix Checklist Card */}
      <div className="rounded-lg border border-zinc-200 bg-white p-6 shadow-sm space-y-6">
        
        {/* Action Bar Header */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-zinc-150 pb-4">
          <div>
            <h3 className="text-xs font-bold text-zinc-950 flex items-center gap-2 tracking-wide uppercase">
              <Key size={14} className="text-zinc-500" />
              Matriks Otorisasi
            </h3>
            <p className="text-[10px] text-zinc-500 mt-1">
              Centang fungsionalitas sistem yang diperbolehkan untuk peran ini.
            </p>
          </div>
          
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => router.push("/dashboard/rbac")}
            >
              Batal
            </Button>
            <Button
              variant="solid"
              size="sm"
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

        {/* Matrix Checklist */}
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-20 space-y-2">
            <RefreshCw size={28} className="text-zinc-400 animate-spin" />
            <span className="text-xs text-zinc-500">Memuat hak akses...</span>
          </div>
        ) : (
          <div className="space-y-8">
            {permissionGroups.map((group) => (
              <div key={group.group} className="space-y-3">
                
                {/* Module Group Name Banner */}
                <div className="bg-zinc-50 border-y border-zinc-200/80 px-4 py-2.5 text-xs font-bold text-zinc-900 uppercase tracking-wider rounded-md">
                  {group.label}
                </div>

                {/* Matrix Headers (Desktop only) */}
                <div className="hidden md:grid md:grid-cols-12 items-center px-4 py-2.5 text-[10px] font-bold text-zinc-500 uppercase tracking-wider border-b border-zinc-100">
                  <div className="col-span-5">Fungsionalitas / Modul</div>
                  <div className="col-span-7 grid grid-cols-6 text-center gap-2">
                    {MATRIX_ACTIONS.map((act) => (
                      <div key={act.key} className="truncate" title={act.label}>
                        {act.label}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Modules Checklist Rows */}
                <div className="divide-y divide-zinc-200/60 border border-zinc-200 rounded-lg overflow-hidden bg-white">
                  {group.modules.map((module) => {
                    const allChecked = module.actions.every((a) => rolePermissions.includes(a.id));
                    
                    return (
                      <div 
                        key={module.resource} 
                        className="flex flex-col md:grid md:grid-cols-12 items-start md:items-center gap-3 p-4 hover:bg-zinc-50/30 transition"
                      >
                        {/* Module Label & Code */}
                        <div className="col-span-12 md:col-span-5 flex justify-between items-start md:block">
                          <div>
                            <span className="text-xs font-semibold text-zinc-950 block">{module.label}</span>
                            <span className="text-[9px] text-zinc-400 font-mono mt-0.5 block">{module.resource}</span>
                          </div>
                          {/* Check all row toggle button */}
                          <button
                            type="button"
                            onClick={() => handleToggleRowAll(module.actions)}
                            className={`text-[9px] font-bold px-2 py-0.5 rounded border transition mt-1.5 ${
                              allChecked
                                ? "bg-zinc-100 border-zinc-300 text-zinc-700 hover:bg-zinc-200"
                                : "bg-white border-zinc-200 text-zinc-500 hover:bg-zinc-50 hover:text-zinc-800"
                            }`}
                          >
                            {allChecked ? "Uncheck All" : "Check All"}
                          </button>
                        </div>

                        {/* Action Checkboxes (Formatted inside aligned Grid Cols) */}
                        <div className="col-span-12 md:col-span-7 w-full grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2 text-center">
                          {MATRIX_ACTIONS.map((act) => {
                            // Find if this module supports this action by checking the actionName string
                            const matchedAction = module.actions.find(
                              (a) => a.action.toLowerCase() === act.label.toLowerCase()
                            );

                            if (!matchedAction) {
                              // Action not supported for this module -> render centered dash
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
                                {/* Mobile label helper */}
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

        {/* Bottom Action bar */}
        <div className="flex justify-end gap-2 border-t border-zinc-150 pt-4 mt-6">
          <Button
            variant="outline"
            onClick={() => router.push("/dashboard/rbac")}
          >
            Kembali ke Peran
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
