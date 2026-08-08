"use client";

import { useEffect, useState, useMemo } from "react";
import SubpageHeader from "@/components/ui/SubpageHeader";
import PermissionGate from "@/components/auth/PermissionGate";
import { useParams, useRouter } from "next/navigation";
import { useLayout } from "@/context/LayoutContext";
import { PermissionGroup, PermissionItem, RoleAdmin } from "@/types";
import { useAuth } from "@/context/AuthContext";
import Button from "@/components/ui/Button";
import SearchInput from "@/components/ui/SearchInput";
import Badge from "@/components/ui/Badge";
import { Key, Save, RefreshCw, Info } from "lucide-react";
import { useRoleDetailQuery, usePermissionsQuery } from "@/hooks/queries/useRbacQueries";
import { useUpdateRoleMutation } from "@/hooks/mutations/useRbacMutations";
import { useDebounce } from "@/hooks";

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
    const resource = (permItem.resource || {}) as Record<string, unknown>;
    const moduleObj = (resource.module || { code: "other", name: "Lainnya" }) as Record<string, unknown>;

    const groupKey = (moduleObj.code as string) || (permItem.module as string) || (permItem.group as string) || "other";
    const groupLabel =
      (moduleObj.name as string) ||
      (permItem.module_name as string) ||
      (permItem.group_label as string) ||
      (permItem.code ? String(permItem.code).split(":")[0] : "Lainnya");

    if (!groupsMap[groupKey]) {
      groupsMap[groupKey] = {
        group: groupKey,
        label: String(groupLabel).toUpperCase(),
        modules: [],
      };
    }

    const moduleKey =
      (resource.code as string) ||
      (permItem.resource_code as string) ||
      (permItem.code ? String(permItem.code).split(":")[0] : "other_resource");
    const moduleLabel =
      (resource.name as string) ||
      (permItem.resource_name as string) ||
      (permItem.name as string) ||
      (permItem.code ? String(permItem.code).split(":")[0] : "Resource Lainnya");

    let existingModule = groupsMap[groupKey].modules.find((m) => m.resource === moduleKey);
    if (!existingModule) {
      existingModule = {
        resource: moduleKey,
        label: String(moduleLabel),
        actions: [],
      };
      groupsMap[groupKey].modules.push(existingModule);
    }

    const rawAction = permItem.action ? String(permItem.action) : permItem.code ? String(permItem.code).split(":")[1] : "read";
    existingModule.actions.push({
      id: Number(permItem.id),
      code: String(permItem.code ?? ""),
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
  const debouncedSearch = useDebounce(moduleSearch, 400);

  const canRead = hasPermission("rbac:read");
  const canUpdate = hasPermission("rbac:update");

  const { data: roleData, isLoading: isRoleLoading } = useRoleDetailQuery(roleId);
  const { data: rawPermissions = [], isLoading: isPermsLoading } = usePermissionsQuery();
  const updateRoleMutation = useUpdateRoleMutation();

  const role: RoleAdmin | null = roleData || null;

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
      const perms = (role.permissions || []) as Array<number | string | { id: number; code?: string }>;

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
    } catch {
      // Handled by TanStack Query & Axios Interceptor
    }
  };

  if (isRoleLoading) {
    return (
      <div className="flex h-[50vh] flex-col items-center justify-center space-y-2">
        <RefreshCw size={28} className="text-text-muted animate-spin" />
        <span className="text-sm font-bold text-text-muted">Memuat detail peran pengguna...</span>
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

        <div className="rounded-lg border border-border bg-white p-6 shadow-sm space-y-6">
          <div className="border-b border-border pb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-navy flex items-center gap-2 tracking-wider uppercase">
                <Key size={14} className="text-text-muted" />
                Matriks Otorisasi
              </h3>
              <p className="text-sm text-text-muted mt-1">
                Centang fungsionalitas sistem yang diperbolehkan untuk peran ini.
              </p>
            </div>
            <div className="w-full sm:w-72">
              <SearchInput placeholder="Cari nama modul..." value={moduleSearch} onChange={setModuleSearch} />
            </div>
          </div>

          {role?.name === "Super Admin" && (
            <div className="flex items-start gap-2.5 rounded-lg border border-warning/30 bg-amber-50 p-4 text-sm font-semibold text-warning">
              <Info className="shrink-0 mt-0.5" size={18} />
              <div className="space-y-1">
                <span className="block font-bold">Hak Akses Super Admin Bersifat Mutlak</span>
                <span className="block font-medium leading-relaxed text-text-muted">
                  Peran &apos;Super Admin&apos; memiliki hak akses penuh ke seluruh fungsionalitas sistem secara otomatis (bypassed). Hak akses ini tidak disimpan di tabel relasi database fungsional secara manual dan tidak dapat diubah.
                </span>
              </div>
            </div>
          )}

          {isPermsLoading ? (
            <div className="flex flex-col items-center justify-center py-20 space-y-2">
              <RefreshCw size={28} className="text-text-muted animate-spin" />
              <span className="text-sm text-text-muted">Memuat hak akses...</span>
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
                    <div className="bg-bg border-y border-border px-4 py-2.5 text-sm font-bold text-navy uppercase tracking-wider rounded-md">
                      {group.label}
                    </div>

                    <div className="hidden md:grid md:grid-cols-12 items-center px-4 py-2.5 text-xs font-bold text-text-muted uppercase tracking-wider border-b border-border bg-bg/50">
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

                    <div className="divide-y divide-border border border-border rounded-lg overflow-hidden bg-white">
                      {filteredModules.map((module) => {
                        const allChecked = module.actions.every((a) => rolePermissions.includes(a.id));

                        return (
                          <div
                            key={module.resource}
                            className="flex flex-col md:grid md:grid-cols-12 items-start md:items-center gap-3 p-4 hover:bg-bg/50 transition"
                          >
                            <div className="col-span-12 md:col-span-5 flex justify-between items-start md:block">
                              <div>
                                <span className="text-sm font-bold text-navy block">{module.label}</span>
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
                                      className="hidden md:flex h-8 items-center justify-center text-text-muted/40 text-sm font-medium"
                                    >
                                      —
                                    </div>
                                  );
                                }

                                const isChecked = rolePermissions.includes(matchedAction.id);

                                return (
                                  <Button
                                    key={act.key}
                                    type="button"
                                    variant={isChecked ? "solid" : "outline"}
                                    size="sm"
                                    disabled={role?.name === "Super Admin"}
                                    onClick={() => handleCheckboxChange(matchedAction.id)}
                                    className={`h-8 flex items-center justify-center gap-2 px-2.5 py-1.5 shadow-none border ${
                                      isChecked ? "bg-navy border-navy text-white" : "bg-white border-border text-navy hover:bg-bg"
                                    }`}
                                    title={`Toggle izin ${act.label}`}
                                  >
                                    <span className={`md:hidden ${isChecked ? "text-white" : "text-text-muted"} font-semibold`}>
                                      {act.label}
                                    </span>
                                    {isChecked || role?.name === "Super Admin" ? (
                                      <span>✓</span>
                                    ) : (
                                      <span className="hidden md:block text-text-muted/40">—</span>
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

          <div className="flex justify-end gap-2 border-t border-border pt-4 mt-6">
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
