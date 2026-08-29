"use client";

import React, { useMemo } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/stores/useAuthStore";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { schoolUserFormSchema, SchoolUserFormInput } from "@/schemas";
import SubpageHeader from "@/components/ui/SubpageHeader";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import Checkbox from "@/components/ui/Checkbox";
import { UserPlus, Save, RefreshCw } from "lucide-react";
import PermissionGate from "@/components/auth/PermissionGate";
import { Role, ClassModel, Major } from "@/types";
import { useCreateSchoolUserMutation } from "@/hooks/mutations/useSchoolUserMutations";
import { useAssignableRolesQuery } from "@/hooks/queries/useRbacQueries";
import { useClassesQuery, useMajorsQuery } from "@/hooks/queries/useMajorClassQueries";

const isSchoolRole = (r: Role) => {
  return r.role_type === "school";
};

const isKaprogRole = (roleName: string) => {
  const n = roleName.toLowerCase();
  return n.includes("kaprog") || n.includes("kaprodi") || n.includes("head of major") || n.includes("kepala program");
};

const isWaliKelasRole = (roleName: string) => {
  const n = roleName.toLowerCase();
  return n.includes("wali kelas") || n.includes("homeroom");
};

export default function CreateSchoolUserPage() {
  const router = useRouter();
  const { hasPermission } = useAuthStore();
  const canCreate = hasPermission("school-users:create");

  const { data: rolesData, isLoading: isLoadingRoles } = useAssignableRolesQuery(canCreate);
  const { data: classesData, isLoading: isLoadingClasses } = useClassesQuery({ per_page: 50 });
  const { data: majorsData, isLoading: isLoadingMajors } = useMajorsQuery({ per_page: 50 });

  const rolesList: Role[] = useMemo(() => rolesData || [], [rolesData]);
  const classesList: ClassModel[] = classesData?.data || [];
  const majorsList: Major[] = majorsData?.data || [];

  const schoolRoles = useMemo(() => {
    return (Array.isArray(rolesList) ? rolesList : []).filter((r) => isSchoolRole(r));
  }, [rolesList]);

  const isMetadataLoading = isLoadingRoles || isLoadingClasses || isLoadingMajors;

  const {
    register,
    handleSubmit,
    setValue,
    control,
    formState: { errors },
  } = useForm<SchoolUserFormInput>({
    resolver: zodResolver(schoolUserFormSchema),
    defaultValues: {
      username: "",
      full_name: "",
      email: "",
      phone_number: "",
      password: "",
      password_confirmation: "",
      nip: "",
      selected_class_id: "",
      selected_major_id: "",
      role_ids: [],
    },
  });

  const watchRoleIds = useWatch({ control, name: "role_ids" });
  const selectedRoleIds = useMemo(() => watchRoleIds || [], [watchRoleIds]);
  const selectedClassId = useWatch({ control, name: "selected_class_id" });
  const selectedMajorId = useWatch({ control, name: "selected_major_id" });

  const selectedRoles = useMemo(() => {
    return schoolRoles.filter((r: Role) => selectedRoleIds.includes(r.id));
  }, [schoolRoles, selectedRoleIds]);

  const showClassField = useMemo(() => {
    return selectedRoles.some((r) => isWaliKelasRole(r.name));
  }, [selectedRoles]);

  const showMajorField = useMemo(() => {
    return selectedRoles.some((r) => isKaprogRole(r.name));
  }, [selectedRoles]);

  const handleRoleToggle = (roleId: number) => {
    const current = selectedRoleIds;
    const next = current.includes(roleId)
      ? current.filter((id) => id !== roleId)
      : [...current, roleId];
    setValue("role_ids", next, { shouldValidate: true });
  };

  const createSchoolUserMutation = useCreateSchoolUserMutation();

  const onSubmit = async (data: SchoolUserFormInput) => {
    if (data.role_ids.length === 0) return;

    interface CreateSchoolUserPayload {
      username: string;
      full_name: string;
      email: string;
      phone_number?: string;
      password?: string;
      password_confirmation?: string;
      role_ids: number[];
      nip?: string | null;
      class_id?: number | null;
      major_id?: number | null;
    }

    const payload: CreateSchoolUserPayload = {
      username: data.username.trim(),
      full_name: data.full_name.trim(),
      email: data.email.trim(),
      phone_number: data.phone_number?.trim() || undefined,
      password: data.password,
      password_confirmation: data.password_confirmation,
      role_ids: data.role_ids,
    };

    payload.nip = data.nip ? data.nip.trim() : null;
    if (showClassField) payload.class_id = data.selected_class_id ? Number(data.selected_class_id) : null;
    if (showMajorField) payload.major_id = data.selected_major_id ? Number(data.selected_major_id) : null;

    try {
      await createSchoolUserMutation.mutateAsync(payload);
      router.push("/dashboard/school/school-users");
    } catch {
    }
  };

  if (isMetadataLoading) {
    return (
      <div className="flex h-[50vh] flex-col items-center justify-center gap-2 text-text-muted">
        <RefreshCw size={24} className="text-teal animate-spin" />
        <span className="text-xs font-medium">Memuat opsi peran sekolah...</span>
      </div>
    );
  }

  return (
    <PermissionGate canAccess={canCreate} redirectTo="/dashboard/school/school-users">
      <div className="w-full space-y-6 animate-in fade-in duration-200">
        <SubpageHeader
          title="Tambah Staf Sekolah Baru"
          subtitle="Daftarkan akun staf, guru pembimbing, wali kelas, atau kepala sekolah ke dalam sistem."
          backUrl="/dashboard/school/school-users"
          icon={UserPlus}
        />

        <div className="bg-white border border-border p-6 rounded-lg shadow-2xs">
          <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <div className="space-y-4">
              <h3 className="font-bold text-navy border-b border-border pb-2 uppercase text-xs tracking-wider">
                Informasi Akun Staf
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input
                  label="Username *"
                  placeholder="username_staf"
                  {...register("username")}
                  error={errors.username?.message}
                />

                <Input
                  label="Nama Lengkap *"
                  placeholder="Masukkan nama lengkap staf..."
                  {...register("full_name")}
                  error={errors.full_name?.message}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input
                  label="Email Resmi *"
                  type="email"
                  placeholder="contoh: guru@sekolah.sch.id"
                  {...register("email")}
                  error={errors.email?.message}
                />

                <Input
                  label="Nomor Telepon / WhatsApp"
                  placeholder="contoh: 08123456789"
                  {...register("phone_number")}
                  error={errors.phone_number?.message}
                />
              </div>  

                <Input
                  label="NIP (Nomor Induk Pegawai)"
                  placeholder="Masukkan Nomor Induk Pegawai..."
                  {...register("nip")}
                  error={errors.nip?.message}
                />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                <Input
                  label="Kata Sandi *"
                  type="password"
                  placeholder="Minimal 8 karakter..."
                  {...register("password")}
                  error={errors.password?.message}
                />

                <Input
                  label="Konfirmasi Kata Sandi *"
                  type="password"
                  placeholder="Ulangi kata sandi di atas..."
                  {...register("password_confirmation")}
                  error={errors.password_confirmation?.message}
                />
              </div>
            </div>

            <div className="space-y-4 pt-4 border-t border-border">
              <h3 className="font-bold text-navy uppercase text-xs tracking-wider">Peran / Jabatan Sekolah *</h3>
              <p className="text-xs text-text-muted">Pilih satu atau lebih peran yang diampu oleh staf ini.</p>
              {errors.role_ids && (
                <p className="text-xs font-semibold text-danger">{errors.role_ids.message}</p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {schoolRoles.map((role) => (
                  <label
                    key={role.id}
                    className={`flex items-center gap-3 p-3 rounded-lg border text-xs cursor-pointer transition-colors ${
                      selectedRoleIds.includes(role.id)
                        ? "bg-teal/10 border-teal font-semibold text-teal"
                        : "bg-white border-border hover:bg-bg text-navy"
                    }`}
                  >
                    <Checkbox
                      checked={selectedRoleIds.includes(role.id)}
                      onChange={() => handleRoleToggle(role.id)}
                    />
                    <span>{role.name}</span>
                  </label>
                ))}
              </div>
            </div>

            {(showClassField || showMajorField) && (
              <div className="space-y-4 pt-4 border-t border-border">
                <h3 className="font-bold text-navy uppercase text-xs tracking-wider">Penugasan Khusus</h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {showClassField && (
                    <Select
                      label="Pilih Rombel Kelas Wali *"
                      value={selectedClassId || ""}
                      onChange={(e) => setValue("selected_class_id", e.target.value)}
                      error={errors.selected_class_id?.message}
                      options={[
                        { value: "", label: "-- Pilih Kelas Wali --" },
                        ...classesList.map((c) => ({ value: String(c.id), label: c.name })),
                      ]}
                    />
                  )}

                  {showMajorField && (
                    <Select
                      label="Pilih Jurusan Kaprog *"
                      value={selectedMajorId || ""}
                      onChange={(e) => setValue("selected_major_id", e.target.value)}
                      error={errors.selected_major_id?.message}
                      options={[
                        { value: "", label: "-- Pilih Jurusan Kaprog --" },
                        ...majorsList.map((m) => ({ value: String(m.id), label: m.name })),
                      ]}
                    />
                  )}
                </div>
              </div>
            )}

            <div className="flex justify-end gap-3 pt-6 border-t border-border">
              <Button
                type="button"
                variant="ghost"
                onClick={() => router.push("/dashboard/school/school-users")}
                disabled={createSchoolUserMutation.isPending}
              >
                Batal
              </Button>
              <Button
                type="submit"
                variant="solid"
                disabled={selectedRoleIds.length === 0 || createSchoolUserMutation.isPending}
                isLoading={createSchoolUserMutation.isPending}
                className="flex items-center gap-1.5 cursor-pointer"
              >
                <Save size={14} />
                Daftarkan Staf
              </Button>
            </div>
          </form>
        </div>
      </div>
    </PermissionGate>
  );
}
