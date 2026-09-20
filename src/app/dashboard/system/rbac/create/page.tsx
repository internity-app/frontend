"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { rbacRoleSchema, RbacRoleInput } from "@/schemas";
import SubpageHeader from "@/components/ui/SubpageHeader";
import PermissionGate from "@/components/auth/PermissionGate";
import { useAuthStore } from "@/stores/useAuthStore";
import { PermissionGroup, PermissionItem } from "@/types";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import Badge from "@/components/ui/Badge";
import { ShieldAlert, Save, RefreshCw, Check } from "lucide-react";
import { usePermissionsQuery } from "@/hooks/queries/system/rolesPermissionsQueries";
import { useCreateRoleMutation } from "@/hooks/mutations/system/rolesPermissionsMutations";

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

export default function CreateRolePage() {
  const { hasPermission } = useAuthStore();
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
        permissions: checkedPermissions,
      });

      router.push("/dashboard/system/rbac");
    } catch {
    }
  };

  return (
    <PermissionGate canAccess={canCreate} redirectTo="/dashboard/system/rbac">
      <div className="space-y-6 animate-in fade-in duration-200">
        <SubpageHeader
          title="Tambah Peran & Matriks Otorisasi"
          subtitle="Buat nama peran baru dan atur hak perizinan akses modulnya sekaligus."
          backUrl="/dashboard/system/rbac"
          icon={ShieldAlert}
        />

        <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm space-y-4">
            <h3 className="text-sm font-bold text-navy-internity uppercase tracking-wider">1. Detail Peran</h3>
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

          <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm space-y-6">
            <div className="border-b border-slate-200 pb-4">
              <h3 className="text-sm md:text-base font-bold text-navy-internity uppercase tracking-wider">
                2. Matriks Otorisasi Modul
              </h3>
              <p className="text-sm text-slate-500 mt-1">
                Centang izin fungsionalitas sistem yang diberikan untuk peran baru ini.
              </p>
            </div>

            {isLoading ? (
              <div className="flex flex-col items-center justify-center py-20 space-y-2">
                <RefreshCw size={28} className="text-slate-500 animate-spin" />
                <span className="text-sm text-slate-500">Memuat hak akses...</span>
              </div>
            ) : (
              <div className="space-y-8">
                {permissionGroups.map((group: PermissionGroup) => (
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
                            onClick={() => handleToggleColumnAll(act.label)}
                            title={`Klik untuk centang/uncheck semua kolom filter ${act.label}`}
                          >
                            {act.label}
                          </Button>
                        ))}
                      </div>
                    </div>

                    <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg overflow-hidden bg-white">
                      {group.modules.map((module) => {
                        const allChecked = module.actions.every((a) => checkedPermissions.includes(a.id));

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

                                const isChecked = checkedPermissions.includes(matchedAction.id);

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
                                      title={`Toggle izin ${act.label}`}
                                    >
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
                ))}
              </div>
            )}

            <div className="flex justify-end gap-2 border-t border-slate-200 pt-4 mt-6">
              <Button type="button" variant="outline" onClick={() => router.push("/dashboard/system/rbac")}>
                Batal
              </Button>
              <PermissionGate canAccess={canCreate}>
                <Button
                  type="submit"
                  variant="teal-internity"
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

