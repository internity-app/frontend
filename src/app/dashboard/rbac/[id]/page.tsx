"use client";

import { useEffect, useState, useMemo } from "react";
import SubpageHeader from "@/components/ui/SubpageHeader";
import PermissionGate from "@/components/auth/PermissionGate";
import { useParams, useRouter } from "next/navigation";
import { useLayout } from "@/context/LayoutContext";
import { PermissionGroup, PermissionItem } from "@/types";
import { useAuth } from "@/context/AuthContext";
import Button from "@/components/ui/Button";
import SearchInput from "@/components/ui/SearchInput";
import Badge from "@/components/ui/Badge";
import { Key, Save, RefreshCw, Info } from "lucide-react";
import { useRoleDetailQuery, usePermissionsQuery } from "@/hooks/queries/useRbacQueries";
import { useUpdateRoleMutation } from "@/hooks/mutations/useRbacMutations";

const MATRIX_ACTIONS = [
  { key: "C", label: "Create" },
  { key: "R", label: "Read" },
  { key: "U", label: "Update" },
  { key: "D", label: "Delete" },
  { key: "A", label: "Approve" },
  { key: "E", label: "Export" },
];

function groupPermissions(flatPermissions: PermissionItem[]): PermissionGroup[] {
  if (!Array.isArray(flatPermissions)) return [];

  const groupsMap: { [key: string]: PermissionGroup } = {};

  flatPermissions.forEach((permItem) => {
    if (!permItem) return;
    const perm = permItem as unknown as Record<string, unknown>;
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
  const { hasPermission } = useAuth();
  const { setHeaderTitle } = useLayout();
  const params = useParams();
  const router = useRouter();

  const roleId = params.id as string;

  const [rolePermissions, setRolePermissions] = useState<number[]>([]);
  const [moduleSearch, setModuleSearch] = useState("");

  const canRead = hasPermission("rbac:read");
  const canUpdate = hasPermission("rbac:update");

  const { data: role, isLoading: isRoleLoading } = useRoleDetailQuery(roleId);
  const { data: rawPermissions = [], isLoading: isPermsLoading } = usePermissionsQuery();
  const updateRoleMutation = useUpdateRoleMutation();

  useEffect(() => {
    if (role) {
      setHeaderTitle(`Akses Kontrol (RBAC) > Hak Akses: ${role.name}`);
    } else {
      setHeaderTitle("Akses Kontrol (RBAC) > Hak Akses");
    }
    return () => setHeaderTitle("");
  }, [role, setHeaderTitle]);

  useEffect(() => {
    if (role) {
      const roleObj = role as unknown as Record<string, unknown>;
      const perms = (roleObj.permissions || roleObj.permission_ids || []) as Array<number | string | { id: number; code?: string }>;

      const activeIds: number[] = [];
      perms.forEach((p) => {
        if (typeof p === "number") {
          activeIds.push(p);
        } else if (typeof p === "string" && !isNaN(Number(p))) {
          activeIds.push(Number(p));
        } else if (p && typeof p === "object") {
          if (p.id) activeIds.push(Number(p.id));
          if (p.code && rawPermissions.length > 0) {
            const foundPerm = rawPermissions.find((rawP) => rawP.code === p.code);
            if (foundPerm && !activeIds.includes(foundPerm.id)) {
              activeIds.push(foundPerm.id);
            }
          }
        } else if (typeof p === "string" && rawPermissions.length > 0) {
          const foundPerm = rawPermissions.find((rawP) => rawP.code === p);
          if (foundPerm && !activeIds.includes(foundPerm.id)) {
            activeIds.push(foundPerm.id);
          }
        }
      });

      setRolePermissions(activeIds);
    }
  }, [role, rawPermissions]);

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
          permission_ids: rolePermissions.map(Number),
          permissions: rolePermissions.map(Number),
        },
      });

      router.push("/dashboard/rbac");
    } catch (err: unknown) {
      console.error("Failed to sync permissions:", err);
    }
  };

  if (isRoleLoading) {
    return (
      <div className="flex h-[50vh] flex-col items-center justify-center space-y-2">
        <RefreshCw size={28} className="text-zinc-400 animate-spin" />
        <span className="text-sm font-bold text-zinc-500">Memuat detail peran pengguna...</span>
      </div>
    );
  }

  const roleTitleName = role?.name || `Peran #${roleId}`;

  return (
    <PermissionGate canAccess={canRead} redirectTo="/dashboard/rbac">
      <div className="space-y-6 animate-in fade-in duration-200">
        <SubpageHeader
          title={`Hak Akses Peran: ${roleTitleName}`}
          subtitle={`Kelola matriks perizinan modul yang dapat diakses oleh peran ${roleTitleName}.`}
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

          {isPermsLoading ? (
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
            <PermissionGate canAccess={canUpdate}>
              <Button
                type="button"
                variant="solid"
                onClick={handleSavePermissions}
                disabled={isPermsLoading || updateRoleMutation.isPending || role?.name === "Super Admin"}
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
