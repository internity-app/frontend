"use client";

import { useEffect, useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { rbacRoleSchema, RbacRoleInput } from "@/schemas";
import SubpageHeader from "@/components/ui/SubpageHeader";
import PermissionGate from "@/components/auth/PermissionGate";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { PermissionGroup, PermissionItem } from "@/types";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import Badge from "@/components/ui/Badge";
import { ShieldAlert, Save, RefreshCw } from "lucide-react";
import { usePermissionsQuery } from "@/hooks/queries/useRbacQueries";
import { useCreateRoleMutation } from "@/hooks/mutations/useRbacMutations";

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

export default function CreateRolePage() {
  const { hasPermission } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();


  const roleTypeOptions = [
    { value: "school", label: "Akademik SMK (Sekolah)" },
    { value: "company", label: "Mitra Industri (Perusahaan)" },
    { value: "student", label: "Peserta PKL (Siswa)" },
    { value: "guardian", label: "Wali Siswa (Orang Tua)" },
  ];

  const [checkedPermissions, setCheckedPermissions] = useState<number[]>([]);

  const canCreate = hasPermission("rbac:create");

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RbacRoleInput>({
    resolver: zodResolver(rbacRoleSchema),
    defaultValues: {
      name: "",
      role_type: "school",
      description: "",
    },
  });

  useEffect(() => {
    setHeaderTitle("Akses Kontrol (RBAC) > Tambah Peran");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const { data: rawPermissions = [], isLoading } = usePermissionsQuery();
  const createRoleMutation = useCreateRoleMutation();

  const permissionGroups = useMemo(() => {
    return groupPermissions(rawPermissions);
  }, [rawPermissions]);

  const handleCheckboxChange = (id: number) => {
    setCheckedPermissions((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  const handleToggleRowAll = (actions: { id: number }[]) => {
    const ids = actions.map((a) => a.id);
    const allChecked = ids.every((id) => checkedPermissions.includes(id));

    if (allChecked) {
      setCheckedPermissions((prev) => prev.filter((id) => !ids.includes(id)));
    } else {
      setCheckedPermissions((prev) => {
        const toAdd = ids.filter((id) => !prev.includes(id));
        return [...prev, ...toAdd];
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

    const allChecked = actionIds.every((id) => checkedPermissions.includes(id));

    if (allChecked) {
      setCheckedPermissions((prev) => prev.filter((id) => !actionIds.includes(id)));
    } else {
      setCheckedPermissions((prev) => {
        const added = actionIds.filter((id) => !prev.includes(id));
        return [...prev, ...added];
      });
    }
  };

  const onSubmit = async (data: RbacRoleInput) => {
    try {
      await createRoleMutation.mutateAsync({
        name: data.name.trim(),
        role_type: data.role_type || "school",
        description: data.description?.trim() || "",
        permission_ids: checkedPermissions,
        permissions: checkedPermissions,
      });

      router.push("/dashboard/rbac");
    } catch {
      // Handled by TanStack Query & Axios Interceptor
    }
  };

  return (
    <PermissionGate canAccess={canCreate} redirectTo="/dashboard/rbac">
      <div className="space-y-6 animate-in fade-in duration-200">
        <SubpageHeader
          title="Tambah Peran & Matriks Otorisasi"
          subtitle="Buat nama peran baru dan atur hak perizinan akses modulnya sekaligus."
          backUrl="/dashboard/rbac"
          icon={ShieldAlert}
        />

        <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <div className="rounded-lg border border-border bg-white p-4 shadow-sm space-y-4">
            <h3 className="text-sm font-bold text-navy uppercase tracking-wider">1. Detail Peran</h3>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
              <Input
                label="Nama Peran *"
                id="role_name"
                {...register("name")}
                error={errors.name?.message}
                placeholder="Contoh: Admin Jurusan RPL"
              />
              <Select
                label="Tipe Peran (Kategori)"
                id="role_type"
                {...register("role_type")}
                options={roleTypeOptions}
              />
              <Input
                label="Deskripsi Peran"
                id="role_description"
                {...register("description")}
                error={errors.description?.message}
                placeholder="Tujuan atau cakupan hak akses peran ini"
              />
            </div>
          </div>

          <div className="rounded-lg border border-border bg-white p-6 shadow-sm space-y-6">
            <div className="border-b border-border pb-4">
              <h3 className="text-sm md:text-base font-bold text-navy uppercase tracking-wider">
                2. Matriks Otorisasi Modul
              </h3>
              <p className="text-sm text-text-muted mt-1">
                Centang izin fungsionalitas sistem yang diberikan untuk peran baru ini.
              </p>
            </div>

            {isLoading ? (
              <div className="flex flex-col items-center justify-center py-20 space-y-2">
                <RefreshCw size={28} className="text-text-muted animate-spin" />
                <span className="text-sm text-text-muted">Memuat hak akses...</span>
              </div>
            ) : (
              <div className="space-y-8">
                {permissionGroups.map((group: PermissionGroup) => (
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
                            onClick={() => handleToggleColumnAll(act.label)}
                            title={`Klik untuk centang/uncheck semua kolom filter ${act.label}`}
                          >
                            {act.label}
                          </Button>
                        ))}
                      </div>
                    </div>

                    <div className="divide-y divide-border border border-border rounded-lg overflow-hidden bg-white">
                      {group.modules.map((module) => {
                        const allChecked = module.actions.every((a) => checkedPermissions.includes(a.id));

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

                                const isChecked = checkedPermissions.includes(matchedAction.id);

                                return (
                                  <Button
                                    key={act.key}
                                    type="button"
                                    variant={isChecked ? "solid" : "outline"}
                                    size="sm"
                                    onClick={() => handleCheckboxChange(matchedAction.id)}
                                    className={`h-8 flex items-center justify-center gap-2 px-2.5 py-1.5 shadow-none border ${
                                      isChecked ? "bg-navy border-navy text-white" : "bg-white border-border text-navy hover:bg-bg"
                                    }`}
                                    title={`Toggle izin ${act.label}`}
                                  >
                                    <span className={`md:hidden ${isChecked ? "text-white" : "text-text-muted"} font-semibold`}>
                                      {act.label}
                                    </span>
                                    {isChecked ? (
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
                ))}
              </div>
            )}

            <div className="flex justify-end gap-2 border-t border-border pt-4 mt-6">
              <Button type="button" variant="outline" onClick={() => router.push("/dashboard/rbac")}>
                Batal
              </Button>
              <PermissionGate canAccess={canCreate}>
                <Button
                  type="submit"
                  variant="solid"
                  disabled={createRoleMutation.isPending}
                  isLoading={createRoleMutation.isPending}
                  className="flex items-center gap-1.5 cursor-pointer"
                >
                  <Save size={14} />
                  Buat Peran Baru
                </Button>
              </PermissionGate>
            </div>
          </div>
        </form>
      </div>
    </PermissionGate>
  );
}
