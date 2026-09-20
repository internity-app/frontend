"use client";

import { useState, useMemo } from "react";
import SubpageHeader from "@/components/ui/SubpageHeader";
import PermissionGate from "@/components/auth/PermissionGate";
import { useParams, useRouter } from "next/navigation";
import { PermissionGroup, PermissionItem, RoleAdmin } from "@/types";
import { useAuthStore } from "@/stores/useAuthStore";
import Button from "@/components/ui/Button";
import SearchInput from "@/components/ui/SearchInput";
import Badge from "@/components/ui/Badge";
import { Key, Save, RefreshCw, Check, Info } from "lucide-react";
import { useRoleDetailQuery, usePermissionsQuery } from "@/hooks/queries/system/rolesPermissionsQueries";
import { useUpdateRoleMutation } from "@/hooks/mutations/system/rolesPermissionsMutations";
import { useDebounce } from "@/hooks";
import { ROLE_IDS } from "@/constants";

const MATRIX_ACTIONS = [
  { key: "C", label: "Create" },
  { key: "R", label: "Read" },
  { key: "U", label: "Update" },
  { key: "D", label: "Delete" },
  { key: "A", label: "Approve" },
  { key: "E", label: "Export" },
    { key: "M", label: "Manage-All" },
];

function groupPermissions(flatPermissions: PermissionItem[]): PermissionGroup[] {
  if (!Array.isArray(flatPermissions)) return [];

  const groupsMap: { [key: string]: PermissionGroup } = {};

  flatPermissions.forEach((permItem) => {
    if (!permItem) return;

    const moduleCode = permItem.resource?.module?.code ?? "other";
    const moduleName = permItem.resource?.module?.name ?? "Lainnya";

    const groupKey = moduleCode;
    const groupLabel = moduleName.toUpperCase();

    if (!groupsMap[groupKey]) {
      groupsMap[groupKey] = {
        group: groupKey,
        label: groupLabel,
        modules: [],
      };
    }

    const resourceCode = permItem.resource?.code ?? "other_resource";
    const resourceName = permItem.resource?.name ?? "Resource Lainnya";

    let existingModule = groupsMap[groupKey].modules.find((m) => m.resource === resourceCode);
    if (!existingModule) {
      existingModule = {
        resource: resourceCode,
        label: resourceName,
        actions: [],
      };
      groupsMap[groupKey].modules.push(existingModule);
    }

    const rawAction = permItem.action ?? "read";
    existingModule.actions.push({
      id: permItem.id,
      code: permItem.code,
      action: rawAction,
    });
  });

  return Object.values(groupsMap);
}

export default function RoleDetailPage() {
  const { hasPermission } = useAuthStore();
  const params = useParams();
  const router = useRouter();

  const roleId = params.id as string;

  const [rolePermissions, setRolePermissions] = useState<number[]>([]);
  const [prevRoleId, setPrevRoleId] = useState<number | string | null>(null);
  const [moduleSearch, setModuleSearch] = useState("");
  const debouncedSearch = useDebounce(moduleSearch, 400);

  const canRead = hasPermission("rbac:read");
  const canUpdate = hasPermission("rbac:update");

  const { data: roleData, isLoading: isRoleLoading } = useRoleDetailQuery(roleId);
  const { data: rawPermissions = [], isLoading: isPermsLoading } = usePermissionsQuery();
  const updateRoleMutation = useUpdateRoleMutation();

  const role: RoleAdmin | null = roleData || null;


  if (role && role.id !== prevRoleId) {
    setPrevRoleId(role.id);
    const activeIds = (role.permissions || []).map((p) => p.id);
    setRolePermissions(activeIds);
  }

  const permissionGroups = useMemo(() => groupPermissions(rawPermissions), [rawPermissions]);

  const handleCheckboxChange = (permissionId: number) => {
    setRolePermissions((prev) => {
      if (prev.includes(permissionId)) {
        return prev.filter((id) => id !== permissionId);
      } else {
        return [...prev, permissionId];
      }
    });
  };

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

  const handleToggleColumnAll = (actionLabel: string) => {
    const actionIds: number[] = [];
    permissionGroups.forEach((group: PermissionGroup) => {
      group.modules.forEach((module) => {
        const act = module.actions.find((a) => a.action && a.action.toLowerCase() === actionLabel.toLowerCase());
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

  const handleSavePermissions = async () => {
    if (!roleId) return;

    try {
      await updateRoleMutation.mutateAsync({
        id: roleId,
        payload: {
          permissions: rolePermissions.map(Number),
        },
      });

      router.push("/dashboard/system/rbac");
    } catch {
      // Handled by TanStack Query & Axios Interceptor
    }
  };

  if (isRoleLoading) {
    return (
      <div className="flex h-[50vh] flex-col items-center justify-center space-y-2">
        <RefreshCw size={28} className="text-slate-500 animate-spin" />
        <span className="text-sm font-bold text-slate-500">Memuat detail peran pengguna...</span>
      </div>
    );
  }

  const roleTitleName = role?.name || `Peran #${roleId}`;

  return (
    <PermissionGate canAccess={canRead} redirectTo="/dashboard/system/rbac">
      <div className="space-y-6 animate-in fade-in duration-200">
        <SubpageHeader
          title={`Hak Akses Peran: ${roleTitleName}`}
          subtitle={`Kelola matriks perizinan modul yang dapat diakses oleh peran ${roleTitleName}.`}
          backUrl="/dashboard/system/rbac"
          icon={Key}
        />

        <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm space-y-6">
          <div className="border-b border-slate-200 pb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-navy-internity flex items-center gap-2 tracking-wider uppercase">
                <Key size={14} className="text-slate-500" />
                Matriks Otorisasi
              </h3>
              <p className="text-sm text-slate-500 mt-1">
                Centang fungsionalitas sistem yang diperbolehkan untuk peran ini.
              </p>
            </div>
            <div className="w-full sm:w-72">
              <SearchInput placeholder="Cari nama modul..." value={moduleSearch} onChange={setModuleSearch} />
            </div>
          </div>

          {role?.id === ROLE_IDS.SUPER_ADMIN && (
            <div className="flex items-start gap-2.5 rounded-lg border border-amber-500/30 bg-amber-50 p-4 text-sm font-semibold text-amber-500">
              <Info className="shrink-0 mt-0.5" size={18} />
              <div className="space-y-1">
                <span className="block font-bold">Hak Akses Super Admin Bersifat Mutlak</span>
                <span className="block font-medium leading-relaxed text-slate-500">
                  Peran &apos;Super Admin&apos; memiliki hak akses penuh ke seluruh fungsionalitas sistem secara otomatis (bypassed). Hak akses ini tidak disimpan di tabel relasi database fungsional secara manual dan tidak dapat diubah.
                </span>
              </div>
            </div>
          )}

          {isPermsLoading ? (
            <div className="flex flex-col items-center justify-center py-20 space-y-2">
              <RefreshCw size={28} className="text-slate-500 animate-spin" />
              <span className="text-sm text-slate-500">Memuat hak akses...</span>
            </div>
          ) : (
            <div className="space-y-8">
              {permissionGroups.map((group: PermissionGroup) => {
                const filteredModules = group.modules.filter(
                  (m) =>
                    (m.label && m.label.toLowerCase().includes(debouncedSearch.toLowerCase())) ||
                    (m.resource && m.resource.toLowerCase().includes(debouncedSearch.toLowerCase()))
                );

                if (filteredModules.length === 0) return null;

                return (
                  <div key={group.group} className="space-y-3">
                    <div className="bg-slate-50 border-y border-slate-200 px-4 py-2.5 text-sm font-bold text-navy-internity uppercase tracking-wider rounded-md">
                      {group.label}
                    </div>

                    <div className="hidden md:grid md:grid-cols-12 items-center px-4 py-2.5 text-xs font-bold text-slate-500 uppercase tracking-wider border-b border-slate-200 bg-slate-50/50">
                      <div className="col-span-5">Fungsionalitas / Modul</div>
                      <div className="col-span-7 grid grid-cols-7 text-center gap-2">
                        {MATRIX_ACTIONS.map((act) => (
                          <Button
                            key={act.key}
                            variant="ghost"
                            size="sm"
                            type="button"
                            disabled={role?.id === ROLE_IDS.SUPER_ADMIN}
                            onClick={() => handleToggleColumnAll(act.label)}
                            title={`Klik untuk centang/uncheck semua kolom filter ${act.label}`}
                          >
                            {act.label}
                          </Button>
                        ))}
                      </div>
                    </div>

                    <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg overflow-hidden bg-white">
                      {filteredModules.map((module) => {
                        const allChecked = module.actions.every((a) => rolePermissions.includes(a.id));

                        return (
                          <div
                            key={module.resource}
                            className="flex flex-col md:grid md:grid-cols-12 items-start md:items-center gap-3 p-4 hover:bg-slate-50/50 transition"
                          >
                            <div className="col-span-12 md:col-span-5 flex justify-between items-start md:block">
                              <div>
                                <span className="text-sm font-bold text-navy-internity block">{module.label}</span>
                                <Badge variant="neutral">{module.resource}</Badge>
                              </div>
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={role?.id === ROLE_IDS.SUPER_ADMIN}
                                onClick={() => handleToggleRowAll(module.actions)}
                              >
                                {allChecked ? "Uncheck All" : "Check All"}
                              </Button>
                            </div>

                            <div className="col-span-12 md:col-span-7 w-full grid grid-cols-2 sm:grid-cols-3 md:grid-cols-7 gap-2 text-center">
                              {MATRIX_ACTIONS.map((act) => {
                                const matchedAction = module.actions.find(
                                  (a) => a.action && a.action.toLowerCase() === act.label.toLowerCase()
                                );

                                if (!matchedAction) {
                                  return (
                                    <div
                                      key={act.key}
                                      className="hidden md:flex h-8 items-center justify-center text-slate-200 text-sm font-medium"
                                    >
                                      â€”
                                    </div>
                                  );
                                }

                                const isChecked = rolePermissions.includes(matchedAction.id);

                                return (
                                  <Button
                                      key={act.key}
                                      type="button"
                                      variant={isChecked ? "teal-internity" : "outline"}
                                      size="sm"
                                      onClick={() => handleCheckboxChange(matchedAction.id)}
                                      className={`group h-8 flex items-center justify-center gap-2 px-2.5 py-1.5 shadow-sm border transition-all ${
                                        isChecked 
                                          ? "bg-emerald-500 border-emerald-500 text-white hover:bg-emerald-500/90 hover:border-emerald-500/90" 
                                          : "bg-white border-slate-200 border-dashed text-slate-500 hover:border-emerald-500 hover:border-solid hover:text-emerald-500 hover:bg-emerald-500/5"
                                      }`}
                                      title={`Toggle izin ${act.label}`} >
                                      <span className={`md:hidden ${isChecked ? "text-white" : "text-slate-500"} font-semibold`}>
                                        {act.label}
                                      </span>
                                      {isChecked ? (
                                        <Check size={16} strokeWidth={3} className="text-white" />
                                      ) : (
                                        <div className="hidden md:block w-3.5 h-3.5 border-2 border-slate-500/40 rounded-sm transition-colors group-hover:border-emerald-500/70" />
                                      )}
                                    </Button>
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

          <div className="flex justify-end gap-2 border-t border-slate-200 pt-4 mt-6">
            <Button type="button" variant="outline" onClick={() => router.push("/dashboard/system/rbac")}>
              Batal
            </Button>
            <PermissionGate canAccess={canUpdate}>
              <Button
                type="button"
                variant="teal-internity"
                onClick={handleSavePermissions}
                disabled={isPermsLoading || updateRoleMutation.isPending || role?.id === ROLE_IDS.SUPER_ADMIN}
                isLoading={updateRoleMutation.isPending}
                className="flex items-center gap-1.5 cursor-pointer"
              >
                <Save size={14} />
                Simpan Perubahan
              </Button>
            </PermissionGate>
          </div>
        </div>
      </div>
    </PermissionGate>
  );
}

