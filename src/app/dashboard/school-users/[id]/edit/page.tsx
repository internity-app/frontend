"use client";

import React, { useEffect, useMemo, use } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { useForm } from "react-hook-form";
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
import { useSchoolUserDetailQuery } from "@/hooks/queries/useSchoolUserQueries";
import { useUpdateSchoolUserMutation } from "@/hooks/mutations/useSchoolUserMutations";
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

export default function EditSchoolUserPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const userId = resolvedParams.id;
  const router = useRouter();
  const { hasPermission } = useAuth();
  const { setHeaderTitle } = useLayout();
  const canUpdate = hasPermission("school-users:update");

  useEffect(() => {
    setHeaderTitle("Edit Staf Sekolah");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  // TanStack Queries for Detail & Dropdowns
  const { data: userData, isLoading: isLoadingUser } = useSchoolUserDetailQuery(userId, canUpdate);
  const { data: rolesData, isLoading: isLoadingRoles } = useAssignableRolesQuery(canUpdate);
  const { data: classesData, isLoading: isLoadingClasses } = useClassesQuery({ per_page: 100 });
  const { data: majorsData, isLoading: isLoadingMajors } = useMajorsQuery({ per_page: 100 });

  const rolesList: Role[] = rolesData || [];
  const classesList: ClassModel[] = classesData?.data || [];
  const majorsList: Major[] = majorsData?.data || [];

  const schoolRoles = useMemo(() => {
    return (Array.isArray(rolesList) ? rolesList : []).filter((r) => isSchoolRole(r));
  }, [rolesList]);

  const isMetadataLoading = isLoadingUser || isLoadingRoles || isLoadingClasses || isLoadingMajors;

  const {
    register,
    handleSubmit,
    setValue,
    reset,
    watch,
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

  const selectedRoleIds = watch("role_ids") || [];

  // Populate form state when user data & roles are available
  useEffect(() => {
    if (userData && schoolRoles.length > 0) {
      const userRolesRaw = userData.roles || [];
      const matchedRoleIds = userRolesRaw
        .map((rItem: unknown) => {
          if (typeof rItem === "string") {
            const found = schoolRoles.find((r) => r.name.toLowerCase() === rItem.toLowerCase());
            return found ? found.id : 0;
          }
          if (rItem && typeof rItem === "object" && "id" in rItem) {
            return Number((rItem as { id: number }).id) || 0;
          }
          return 0;
        })
        .filter((id: number) => id > 0);

      const supervisor = userData.school_supervisor as Record<string, unknown> | null | undefined;
      const homeroomClass = supervisor?.homeroom_class as { id?: number; name?: string } | undefined;
      const profile = userData.profile;

      const nip = (supervisor?.employee_number as string) || (profile?.nip as string) || userData.employee_number || "";
      const classId = profile?.class_id || homeroomClass?.id || "";
      const majorId = profile?.major_id || "";

      reset({
        username: userData.username || "",
        full_name: userData.full_name || "",
        email: userData.email || "",
        phone_number: userData.phone_number || "",
        password: "",
        password_confirmation: "",
        nip: String(nip),
        selected_class_id: classId ? String(classId) : "",
        selected_major_id: majorId ? String(majorId) : "",
        role_ids: matchedRoleIds,
      });
    }
  }, [userData, schoolRoles, reset]);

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

  // TanStack Mutation for Update School User
  const updateSchoolUserMutation = useUpdateSchoolUserMutation();

  const onSubmit = async (data: SchoolUserFormInput) => {
    if (data.role_ids.length === 0) return;

    const payload: Record<string, unknown> = {
      username: data.username.trim(),
      full_name: data.full_name.trim(),
      email: data.email.trim(),
      phone_number: data.phone_number?.trim() || undefined,
      role_ids: data.role_ids,
    };

    if (data.password) {
      payload.password = data.password;
      payload.password_confirmation = data.password_confirmation;
    }

    if (data.nip) payload.nip = data.nip.trim();
    if (showClassField && data.selected_class_id) payload.class_id = Number(data.selected_class_id);
    if (showMajorField && data.selected_major_id) payload.major_id = Number(data.selected_major_id);

    try {
      await updateSchoolUserMutation.mutateAsync({ id: userId, payload });
      router.push("/dashboard/school-users");
    } catch {
      // Handled by TanStack Query & Axios Interceptor
    }
  };

  if (isMetadataLoading) {
    return (
      <div className="flex h-[50vh] flex-col items-center justify-center gap-2 text-text-muted">
        <RefreshCw size={24} className="text-teal animate-spin" />
        <span className="text-xs font-medium">Memuat data staf sekolah...</span>
      </div>
    );
  }

  return (
    <PermissionGate canAccess={canUpdate} redirectTo="/dashboard/school-users">
      <div className="w-full space-y-6 animate-in fade-in duration-200">
        <SubpageHeader
          title="Edit Staf Sekolah"
          subtitle="Perbarui profil, peranan/jabatan, serta penugasan staf sekolah."
          backUrl="/dashboard/school-users"
          icon={UserPlus}
        />

        <div className="bg-white border border-border p-6 rounded-lg shadow-2xs">
          <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            {/* Main Account Info */}
            <div className="space-y-4">
              <h3 className="font-bold text-navy border-b border-border pb-2 uppercase text-xs tracking-wider">
                Informasi Akun Staf
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input
                  label="Username *"
                  disabled
                  className="bg-bg cursor-not-allowed opacity-80 font-semibold"
                  {...register("username")}
                  error={errors.username?.message}
                />

                <Input
                  label="Nama Lengkap *"
                  placeholder="Masukkan nama lengkap staf..."
                  {...register("full_name")}
                  error={errors.full_name?.message}
                />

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

                <Input
                  label="NIP / NUPTK"
                  placeholder="Masukkan Nomor Induk Pegawai..."
                  {...register("nip")}
                  error={errors.nip?.message}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                <Input
                  label="Kata Sandi Baru (Opsional)"
                  type="password"
                  placeholder="Biarkan kosong jika tidak diubah..."
                  {...register("password")}
                  error={errors.password?.message}
                />

                <Input
                  label="Konfirmasi Kata Sandi Baru"
                  type="password"
                  placeholder="Ulangi kata sandi baru di atas..."
                  {...register("password_confirmation")}
                  error={errors.password_confirmation?.message}
                />
              </div>
            </div>

            {/* Role Selection */}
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

            {/* Role-Specific Conditional Dropdowns */}
            {(showClassField || showMajorField) && (
              <div className="space-y-4 pt-4 border-t border-border">
                <h3 className="font-bold text-navy uppercase text-xs tracking-wider">Penugasan Khusus</h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {showClassField && (
                    <Select
                      label="Pilih Rombel Kelas Wali *"
                      value={watch("selected_class_id") || ""}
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
                      value={watch("selected_major_id") || ""}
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

            {/* Form Actions */}
            <div className="flex justify-end gap-3 pt-6 border-t border-border">
              <Button
                type="button"
                variant="ghost"
                onClick={() => router.push("/dashboard/school-users")}
                disabled={updateSchoolUserMutation.isPending}
              >
                Batal
              </Button>
              <Button
                type="submit"
                variant="solid"
                disabled={selectedRoleIds.length === 0 || updateSchoolUserMutation.isPending}
                isLoading={updateSchoolUserMutation.isPending}
                className="flex items-center gap-1.5 cursor-pointer"
              >
                <Save size={14} />
                Simpan Perubahan
              </Button>
            </div>
          </form>
        </div>
      </div>
    </PermissionGate>
  );
}
