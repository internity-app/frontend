"use client";

import { useEffect, useState, useRef } from "react";
import SubpageHeader from "@/components/ui/SubpageHeader";
import PermissionGate from "@/components/auth/PermissionGate";
import { userService } from "@/services";
import { useParams, useRouter } from "next/navigation";
import { useLayout } from "@/context/LayoutContext";
import { RoleAdmin, PermissionGroup } from "@/types";
import { useAuth } from "@/context/AuthContext";
import Button from "@/components/ui/Button";

import SearchInput from "@/components/ui/SearchInput";
import Badge from "@/components/ui/Badge";
import { toast } from "@/lib/toast";
import { getErrorMessage } from "@/lib/utils";
import { Key, Save, RefreshCw, Info } from "lucide-react";

const MATRIX_ACTIONS = [
  { key: "C", label: "Create" },
  { key: "R", label: "Read" },
  { key: "U", label: "Update" },
  { key: "D", label: "Delete" },
  { key: "A", label: "Approve" },
  { key: "E", label: "Export" },
];

function groupPermissions(flatPermissions: Record<string, unknown>[]): PermissionGroup[] {
  if (!Array.isArray(flatPermissions)) return [];

  const groupsMap: { [key: string]: PermissionGroup } = {};

  flatPermissions.forEach((permItem) => {
    if (!permItem) return;
    const perm = permItem as Record<string, unknown>;
    const resource = (perm.resource || {}) as Record<string, unknown>;
    const moduleObj = (resource.module || { code: "other", name: "Lainnya" }) as Record<string, unknown>;

    const groupKey = (moduleObj.code as string) || (perm.module as string) || (perm.group as string) || "other";
    const groupLabel =
      (moduleObj.name as string) ||
      (perm.module_name as string) ||
      (perm.group_label as string) ||
      (perm.code ? String(perm.code).split(":")[0] : "Lainnya");

    if (!groupsMap[groupKey]) {
      groupsMap[groupKey] = {
        group: groupKey,
        label: String(groupLabel).toUpperCase(),
        modules: [],
      };
    }

    const moduleKey =
      (resource.code as string) ||
      (perm.resource_code as string) ||
      (perm.code ? String(perm.code).split(":")[0] : "other_resource");
    const moduleLabel =
      (resource.name as string) ||
      (perm.resource_name as string) ||
      (perm.name as string) ||
      (perm.code ? String(perm.code).split(":")[0] : "Resource Lainnya");

    let existingModule = groupsMap[groupKey].modules.find((m) => m.resource === moduleKey);
    if (!existingModule) {
      existingModule = {
        resource: moduleKey,
        label: String(moduleLabel),
        actions: [],
      };
      groupsMap[groupKey].modules.push(existingModule);
    }

    const rawAction = perm.action ? String(perm.action) : perm.code ? String(perm.code).split(":")[1] : "read";
    existingModule.actions.push({
      id: Number(perm.id),
      code: String(perm.code ?? ""),
      action: rawAction,
    });
  });

  return Object.values(groupsMap);
}

export default function RoleDetailPage() {
  const { hasPermission, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const params = useParams();
  const router = useRouter();

  const roleId = params.id as string;

  const [role, setRole] = useState<RoleAdmin | null>(null);
  const [rolePermissions, setRolePermissions] = useState<number[]>([]);
  const [moduleSearch, setModuleSearch] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const canRead = hasPermission("rbac:read");
  const canUpdate = hasPermission("rbac:update");

  useEffect(() => {
    if (role) {
      setHeaderTitle(`Akses Kontrol (RBAC) > Hak Akses: ${role.name}`);
    } else {
      setHeaderTitle("Akses Kontrol (RBAC) > Hak Akses");
    }
  }, [role, setHeaderTitle]);

  useEffect(() => {
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const [permissionGroups, setPermissionGroups] = useState<PermissionGroup[]>([]);

  const [isRolesLoading, setIsRolesLoading] = useState(true);
  const [isPermsLoading, setIsPermsLoading] = useState(true);
  const [isActiveLoading, setIsActiveLoading] = useState(true);

  const fetchRoleDataAndPermissions = async () => {
    if (authLoading || (!canUpdate && !canRead) || !roleId) return;
    try {
      setIsRolesLoading(true);
      setIsPermsLoading(true);
      setIsActiveLoading(true);

      const [rolesRes, permsRes] = await Promise.all([userService.getRoles(), userService.getPermissions()]);

      const rolesObj = rolesRes.data as Record<string, unknown>;
      const fetchedRoles = Array.isArray(rolesObj?.data) ? rolesObj.data : Array.isArray(rolesRes.data) ? rolesRes.data : [];
      const rolesList = fetchedRoles as unknown as RoleAdmin[];

      const currentRole = rolesList.find((r: RoleAdmin) => r.id === parseInt(roleId));
      if (currentRole) setRole(currentRole);

      const permsObj = permsRes.data as Record<string, unknown>;
      const rawPerms = Array.isArray(permsObj?.data) ? permsObj.data : Array.isArray(permsRes.data) ? permsRes.data : [];
      setPermissionGroups(groupPermissions(rawPerms as Record<string, unknown>[]));

      let activePerms: number[] = [];
      if (currentRole) {
        const cRoleRec = currentRole as unknown as Record<string, unknown>;
        if (Array.isArray(cRoleRec.permissions)) {
          activePerms = cRoleRec.permissions.map((p) =>
            typeof p === "number" ? p : Number((p as Record<string, unknown>).id)
          );
        }
      }

      if (activePerms.length === 0 && userService.getRolePermissions) {
        try {
          const rolePermsRes = await userService.getRolePermissions(roleId);
          if (rolePermsRes) {
            const rPermsObj = rolePermsRes.data as Record<string, unknown>;
            const rawRolePerms = Array.isArray(rPermsObj?.data) ? rPermsObj.data : Array.isArray(rolePermsRes.data) ? rolePermsRes.data : [];
            if (Array.isArray(rawRolePerms)) {
              activePerms = rawRolePerms.map((p) =>
                typeof p === "number" ? p : Number((p as Record<string, unknown>).id)
              );
            }
          }
        } catch {
          // fallback
        }
      }

      setRolePermissions(activePerms);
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

  const isSavingRef = useRef(false);
  const handleSavePermissions = async () => {
    if (isSavingRef.current || !roleId) return;
    isSavingRef.current = true;
    setIsSaving(true);

    try {
      await userService.updateRole(roleId, {
        permission_ids: rolePermissions.map(Number),
      });

      sessionStorage.setItem("alert_message_success", "Hak akses peran berhasil diperbarui!");
      router.push("/dashboard/rbac");
    } catch (err: unknown) {
      console.error("Failed to sync permissions:", err);
      toast.error(getErrorMessage(err));
      isSavingRef.current = false;
      setIsSaving(false);
    }
  };

  const isLoading = isRolesLoading || isPermsLoading || isActiveLoading;

  return (
    <PermissionGate canAccess={canRead} redirectTo="/dashboard/rbac">
      <div className="space-y-6 animate-in fade-in duration-200">
        <SubpageHeader
          title={`Hak Akses Peran: ${role?.name || "..."}`}
          subtitle={`Kelola matriks perizinan modul yang dapat diakses oleh peran ${role?.name || "..."}.`}
          backUrl="/dashboard/rbac"
          icon={Key}
        />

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
            <div className="w-full sm:w-72">
              <SearchInput placeholder="Cari nama modul..." value={moduleSearch} onChange={setModuleSearch} />
            </div>
          </div>

          {role?.name === "Super Admin" && (
            <div className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm md:text-base font-semibold text-amber-800">
              <Info className="shrink-0 mt-0.5" size={18} />
              <div className="space-y-1">
                <span className="block font-bold">Hak Akses Super Admin Bersifat Mutlak</span>
                <span className="block font-medium leading-relaxed">
                  Peran &apos;Super Admin&apos; memiliki hak akses penuh ke seluruh fungsionalitas sistem secara otomatis (bypassed). Hak akses ini tidak disimpan di tabel relasi database fungsional secara manual dan tidak dapat diubah.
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
                const filteredModules = group.modules.filter(
                  (m) =>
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
                        {MATRIX_ACTIONS.map((act) => (
                          <Button
                            key={act.key}
                            variant="ghost"
                            size="sm"
                            type="button"
                            disabled={role?.name === "Super Admin"}
                            onClick={() => handleToggleColumnAll(act.label)}
                            title={`Klik untuk centang/uncheck semua kolom filter ${act.label}`}
                          >
                            {act.label}
                          </Button>
                        ))}
                      </div>
                    </div>

                    <div className="divide-y divide-zinc-200/60 border border-zinc-200 rounded-lg overflow-hidden bg-white">
                      {filteredModules.map((module) => {
                        const allChecked = module.actions.every((a) => rolePermissions.includes(a.id));

                        return (
                          <div
                            key={module.resource}
                            className="flex flex-col md:grid md:grid-cols-12 items-start md:items-center gap-3 p-4 hover:bg-zinc-50/30 transition"
                          >
                            <div className="col-span-12 md:col-span-5 flex justify-between items-start md:block">
                              <div>
                                <span className="text-sm md:text-base font-bold text-zinc-950 block">{module.label}</span>
                                <Badge variant="neutral">{module.resource}</Badge>
                              </div>
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={role?.name === "Super Admin"}
                                onClick={() => handleToggleRowAll(module.actions)}
                              >
                                {allChecked ? "Uncheck All" : "Check All"}
                              </Button>
                            </div>

                            <div className="col-span-12 md:col-span-7 w-full grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2 text-center">
                              {MATRIX_ACTIONS.map((act) => {
                                const matchedAction = module.actions.find(
                                  (a) => a.action && a.action.toLowerCase() === act.label.toLowerCase()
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
            <Button type="button" variant="outline" onClick={() => router.push("/dashboard/rbac")}>
              Batal
            </Button>
            <Button
              type="button"
              variant="solid"
              onClick={handleSavePermissions}
              disabled={isLoading || isSaving || role?.name === "Super Admin"}
              isLoading={isSaving}
              className="flex items-center gap-1.5 cursor-pointer"
            >
              <Save size={14} />
              Simpan Perubahan
            </Button>
          </div>
        </div>
      </div>
    </PermissionGate>
  );
}
