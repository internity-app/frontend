"use client";

import React, { useEffect, useState, useRef } from "react";
import SubpageHeader from "@/components/ui/SubpageHeader";
import PermissionGate from "@/components/auth/PermissionGate";
import { userService } from "@/services";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { PermissionGroup } from "@/types";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import Badge from "@/components/ui/Badge";
import { toast } from "@/lib/toast";
import { 
  ShieldAlert, 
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

// Helper function to group flat permissions from the backend into module matrices
function groupPermissions(flatPermissions: Record<string, unknown>[]): PermissionGroup[] {
  if (!Array.isArray(flatPermissions)) return [];

  const groupsMap: { [key: string]: PermissionGroup } = {};

  flatPermissions.forEach((perm: any) => {
    if (!perm) return;
    const resource = (perm.resource || {}) as Record<string, unknown>;
    const module = (resource.module || { code: "other", name: "Lainnya" }) as Record<string, unknown>;

    const groupKey = (module.code as string) || (perm.module as string) || (perm.group as string) || "other";
    const groupLabel = (module.name as string) || (perm.module_name as string) || (perm.group_label as string) || (perm.code ? String(perm.code).split(":")[0] : "Lainnya");

    if (!groupsMap[groupKey]) {
      groupsMap[groupKey] = {
        group: groupKey,
        label: String(groupLabel).toUpperCase(),
        modules: [],
      };
    }

    const moduleKey = (resource.code as string) || (perm.resource_code as string) || (perm.code ? String(perm.code).split(":")[0] : "other_resource");
    const moduleLabel = (resource.name as string) || (perm.resource_name as string) || perm.name || (perm.code ? String(perm.code).split(":")[0] : "Resource Lainnya");

    let existingModule = groupsMap[groupKey].modules.find((m) => m.resource === moduleKey);
    if (!existingModule) {
      existingModule = {
        resource: moduleKey,
        label: String(moduleLabel),
        actions: [],
      };
      groupsMap[groupKey].modules.push(existingModule);
    }

    const rawAction = perm.action ? String(perm.action) : (perm.code ? String(perm.code).split(":")[1] : "read");
    existingModule.actions.push({
      id: Number(perm.id),
      code: String(perm.code ?? ""),
      action: rawAction,
    });
  });

  return Object.values(groupsMap);
}

export default function CreateRolePage() {
  const { hasRole, hasPermission, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();

  const [roleName, setRoleName] = useState("");
  const [roleDescription, setRoleDescription] = useState("");
  const [roleType, setRoleType] = useState("school");

  const roleTypeOptions = [
    { value: "school", label: "Akademik SMK (Sekolah)" },
    { value: "company", label: "Mitra Industri (Perusahaan)" },
    { value: "student", label: "Peserta PKL (Siswa)" },
    { value: "guardian", label: "Wali Siswa (Orang Tua)" },
  ];
  
  const [checkedPermissions, setCheckedPermissions] = useState<number[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  
  const canRead = hasRole("Super Admin") || hasPermission("rbac:read");
  const canCreate = hasRole("Super Admin") || hasPermission("rbac:create");
  const canUpdate = hasRole("Super Admin") || hasPermission("rbac:update");
  const canDelete = hasRole("Super Admin") || hasPermission("rbac:delete");

  // Sinkronisasi judul header halaman
  useEffect(() => {
    setHeaderTitle("Akses Kontrol (RBAC) > Tambah Peran");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  // ==========================================
  //  MANUAL FETCHING STATE
  // ==========================================
  const [permissionGroups, setPermissionGroups] = useState<PermissionGroup[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (authLoading || !canCreate) return;
    let isMounted = true;
    const fetchPermissions = async () => {
      try {
        setIsLoading(true);
        const res = await userService.getPermissions();
        if (isMounted) {
          const rawPerms = (res.data as any)?.data || res.data || [];
          setPermissionGroups(groupPermissions(Array.isArray(rawPerms) ? rawPerms : []));
        }
      } catch (err) {
        console.error(err);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };
    fetchPermissions();
    return () => { isMounted = false; };
  }, [authLoading]);

  // Ubah status pilihan izin tunggal
  const handleCheckboxChange = (id: number) => {
    setCheckedPermissions((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  // Pilih atau batalkan semua izin dalam satu baris modul
  const handleToggleRowAll = (actions: { id: number }[]) => {
    const ids = actions.map(a => a.id);
    const allChecked = ids.every(id => checkedPermissions.includes(id));

    if (allChecked) {
      setCheckedPermissions((prev) => prev.filter(id => !ids.includes(id)));
    } else {
      setCheckedPermissions((prev) => {
        const toAdd = ids.filter(id => !prev.includes(id));
        return [...prev, ...toAdd];
      });
    }
  };

  // Pilih atau batalkan semua izin dalam satu kolom aksi (Filament Shield Style)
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

  const isSavingRef = useRef(false);
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSavingRef.current) return;
    isSavingRef.current = true;
    setIsSaving(true);

    if (!roleName.trim()) {
      toast.info("Nama Peran wajib diisi.");
      isSavingRef.current = false;
      setIsSaving(false);
      return;
    }

    try {
      const roleRes = await userService.createRole({
        name: roleName,
        role_type: roleType,
        description: roleDescription,
        permission_ids: checkedPermissions
      });

      sessionStorage.setItem("alert_message_success", `Peran '${roleName}' beserta otorisasi modul terpilih berhasil dibuat!`);
      
      router.push("/dashboard/rbac");
    } catch (err: unknown) {
      isSavingRef.current = false;
      setIsSaving(false);
      console.error("Failed to save new role:", err);
      const axiosErr = err as { response?: { data?: { message?: string; errors?: Record<string, string[]> } } };
      const validationErrors = axiosErr.response?.data?.errors;
      const errorText = validationErrors 
        ? Object.values(validationErrors).flat().join("\n") 
        : (axiosErr.response?.data?.message || "Terjadi kesalahan saat menyimpan peran.");
      toast.error(errorText);
      isSavingRef.current = false;
      setIsSaving(false);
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

      <form onSubmit={handleSubmit} className="space-y-6">
        
        <div className="rounded-lg border border-zinc-200 bg-white p-4 shadow-sm space-y-4">
          <h3 className="text-sm font-bold text-zinc-950 uppercase tracking-wide">
            1. Detail Peran
          </h3>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
            <Input
              label="Nama Peran"
              required
              id="role_name"
              value={roleName}
              onChange={(e) => setRoleName(e.target.value)}
              placeholder="Contoh: Admin Jurusan RPL"
            />
            <Select
              label="Tipe Peran (Kategori)"
              id="role_type"
              value={roleType}
              onChange={(e) => setRoleType(e.target.value)}
              options={roleTypeOptions}
            />
            <Input
              label="Deskripsi Peran"
              id="role_description"
              value={roleDescription}
              onChange={(e) => setRoleDescription(e.target.value)}
              placeholder="Tujuan atau cakupan hak akses peran ini"
            />
          </div>
        </div>

        <div className="rounded-lg border border-zinc-200 bg-white p-6 shadow-sm space-y-6">
          
          <div className="border-b border-zinc-200 pb-4">
            <h3 className="text-sm md:text-base font-bold text-zinc-950 uppercase tracking-wide">
              2. Matriks Otorisasi Modul
            </h3>
            <p className="text-sm md:text-base text-zinc-500 mt-1">
              Centang izin fungsionalitas sistem yang diberikan untuk peran baru ini.
            </p>
          </div>

          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-20 space-y-2">
              <RefreshCw size={28} className="text-zinc-400 animate-spin" />
              <span className="text-sm md:text-base text-zinc-500">Memuat hak akses...</span>
            </div>
          ) : (
            <div className="space-y-8">
              {permissionGroups.map((group: PermissionGroup) => (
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
                          onClick={() => handleToggleColumnAll(act.label)}
                          title={`Klik untuk centang/uncheck semua kolom filter ${act.label}`}
                        >
                          {act.label}
                        </Button>
                      ))}
                    </div>
                  </div>

                  <div className="divide-y divide-zinc-200/60 border border-zinc-200 rounded-lg overflow-hidden bg-white">
                    {group.modules.map((module) => {
                      const allChecked = module.actions.every((a) => checkedPermissions.includes(a.id));
                      
                      return (
                        <div 
                          key={module.resource} 
                          className="flex flex-col md:grid md:grid-cols-12 items-start md:items-center gap-3 p-4 hover:bg-zinc-50/30 transition"
                        >
                          <div className="col-span-12 md:col-span-5 flex justify-between items-start md:block">
                            <div>
                              <span className="text-sm md:text-base font-bold text-zinc-900 block">{module.label}</span>
                              <Badge variant="neutral">{module.resource}</Badge>
                            </div>
                            <Button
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
                                    className="hidden md:flex h-8 items-center justify-center text-zinc-300 text-sm md:text-base font-medium"
                                  >
                                    —
                                  </div>
                                );
                              }

                              const isChecked = checkedPermissions.includes(matchedAction.id);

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
              type="button"
              variant="outline"
              onClick={() => router.push("/dashboard/rbac")}
            >
              Batal
            </Button>
            <Button
              type="submit"
              variant="solid"
              disabled={isSaving}
              isLoading={isSaving}
              className="flex items-center gap-1.5"
            >
              <Save size={14} />
              Buat Peran Baru
            </Button>
          </div>

        </div>

      </form>

    </div>
    </PermissionGate>
  );
}
